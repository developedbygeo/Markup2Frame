use std::collections::HashMap;
use std::sync::{Mutex, MutexGuard, PoisonError};

use super::session::{PtySession, TerminalSize};
use crate::error::{AppError, AppResult, PtyCode};

pub type TerminalId = u32;

#[derive(Default)]
pub struct Terminals {
    open: Mutex<OpenTerminals>,
}

#[derive(Default)]
struct OpenTerminals {
    sessions: HashMap<TerminalId, PtySession>,
    last_id: TerminalId,
}

impl Terminals {
    pub fn reserve_id(&self) -> TerminalId {
        let mut open = self.lock();
        open.last_id += 1;
        open.last_id
    }

    pub fn add(&self, id: TerminalId, session: PtySession) {
        self.lock().sessions.insert(id, session);
    }

    pub fn write(&self, id: TerminalId, input: &[u8]) -> AppResult<()> {
        self.lock()
            .sessions
            .get_mut(&id)
            .ok_or_else(unknown_terminal)?
            .write(input)
    }

    pub fn resize(&self, id: TerminalId, size: TerminalSize) -> AppResult<()> {
        self.lock()
            .sessions
            .get(&id)
            .ok_or_else(unknown_terminal)?
            .resize(size)
    }

    pub fn close(&self, id: TerminalId) {
        self.lock().sessions.remove(&id);
    }

    pub fn close_all(&self) {
        self.lock().sessions.clear();
    }

    fn lock(&self) -> MutexGuard<'_, OpenTerminals> {
        self.open.lock().unwrap_or_else(PoisonError::into_inner)
    }
}

fn unknown_terminal() -> AppError {
    AppError::pty(PtyCode::UnknownTerminal)
}

#[cfg(test)]
mod tests {
    use super::*;

    const SIZE: TerminalSize = TerminalSize {
        columns: 80,
        rows: 24,
    };

    #[test]
    fn hands_out_a_new_id_every_time() {
        let terminals = Terminals::default();

        assert_eq!([terminals.reserve_id(), terminals.reserve_id()], [1, 2]);
    }

    #[test]
    fn reports_a_terminal_that_is_not_open() {
        let terminals = Terminals::default();
        let unknown = Err(AppError::pty(PtyCode::UnknownTerminal));

        assert_eq!(terminals.write(7, b"ls\n"), unknown);
        assert_eq!(terminals.resize(7, SIZE), unknown);
    }

    #[test]
    fn closing_a_terminal_that_is_not_open_does_nothing() {
        let terminals = Terminals::default();

        terminals.close(7);
        terminals.close_all();
    }
}
