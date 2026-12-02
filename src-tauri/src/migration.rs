use rusty_leveldb::{Options, DB};
use std::error::Error;
use std::fs::{self, OpenOptions};
use std::io;
use std::path::Path;

const KEY: &[u8] = b"_pace://app\0\x01pace.preferences";

pub fn read_electron_preferences() -> Result<Option<String>, Box<dyn Error>> {
    let Some(app_data) = std::env::var_os("APPDATA") else {
        return Ok(None);
    };
    let path = Path::new(&app_data).join("Pace/Local Storage/leveldb");
    if !path.try_exists()? {
        return Ok(None);
    }
    read_snapshot(&path)
}

fn read_snapshot(source: &Path) -> Result<Option<String>, Box<dyn Error>> {
    // Chromium may be writing or compacting the store until Electron exits.
    let lock = OpenOptions::new()
        .read(true)
        .write(true)
        .open(source.join("LOCK"))?;
    lock.try_lock()?;
    let snapshot = tempfile::tempdir()?;
    for entry in fs::read_dir(source)? {
        let entry = entry?;
        let name = entry.file_name();
        let filename = name.to_string_lossy();
        let database_file = filename == "CURRENT"
            || filename.starts_with("MANIFEST-")
            || matches!(
                entry.path().extension().and_then(|ext| ext.to_str()),
                Some("ldb" | "sst" | "log")
            );
        if database_file && entry.file_type()?.is_file() {
            fs::copy(entry.path(), snapshot.path().join(name))?;
        }
    }
    drop(lock);
    // Opening LevelDB can replay its journal and write a new manifest.
    let options = Options {
        create_if_missing: false,
        ..Options::default()
    };
    let mut database = DB::open(snapshot.path(), options)?;
    let latest = database.get_snapshot();
    database
        .get_at(&latest, KEY)?
        .map(|entry| decode_dom_string(&entry))
        .transpose()
        .map_err(Into::into)
}

fn decode_dom_string(data: &[u8]) -> io::Result<String> {
    let invalid = || io::Error::new(io::ErrorKind::InvalidData, "Invalid Chromium storage string");
    match data.split_first() {
        Some((1, bytes)) => Ok(bytes.iter().map(|byte| char::from(*byte)).collect()),
        Some((0, bytes)) if bytes.len() % 2 == 0 => {
            let units: Vec<_> = bytes
                .chunks_exact(2)
                .map(|pair| u16::from_le_bytes([pair[0], pair[1]]))
                .collect();
            String::from_utf16(&units).map_err(|_| invalid())
        }
        _ => Err(invalid()),
    }
}
