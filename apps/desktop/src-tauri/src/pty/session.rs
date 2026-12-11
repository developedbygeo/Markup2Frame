use std::io::{Read, Write};
use std::path::Path;
use std::sync::mpsc::channel;
use std::thread;

use portable_pty::{native_pty_system, ChildKiller, CommandBuilder, MasterPty, PtySize};

use super::batching::forward_in_batches;
use super::shell::ShellCommand;
use crate::error::{AppError, AppResult, PtyCode};

const READ_BUFFER_BYTES: usize = 8 * 1024;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct TerminalSize {
    pub columns: u16,
    pub rows: u16,
}

pub struct SessionListeners {
    pub on_output: Box<dyn FnMut(Vec<u8>) + Send>,
    pub on_exit: Box<dyn FnOnce(Option<u32>) + Send>,
}

pub struct PtySession {
    master: Box<dyn MasterPty + Send>,
    writer: Box<dyn Write + Send>,
    killer: Box<dyn ChildKiller + Send + Sync>,
}

impl PtySession {
    pub fn spawn(
        shell: &ShellCommand,
        working_folder: &Path,
        extra_environment: &[(String, String)],
        size: TerminalSize,
        listeners: SessionListeners,
    ) -> AppResult<Self> {
        let spawn_failed = |error: &dyn std::fmt::Display| {
            AppError::pty_with_detail(PtyCode::SpawnFailed, error.to_string())
        };

        let pty = native_pty_system()
            .openpty(pty_size(size))
            .map_err(|error| spawn_failed(&error))?;

        let mut command = CommandBuilder::new(&shell.program);
        command.args(&shell.arguments);
        command.cwd(working_folder);
        for (name, value) in extra_environment {
            command.env(name, value);
        }

        let mut child = pty
            .slave
            .spawn_command(command)
            .map_err(|error| spawn_failed(&error))?;
        drop(pty.slave);

        let reader = pty
            .master
            .try_clone_reader()
            .map_err(|error| spawn_failed(&error))?;
        let writer = pty
            .master
            .take_writer()
            .map_err(|error| spawn_failed(&error))?;
        let killer = child.clone_killer();

        forward_output(reader, listeners.on_output);
        thread::spawn(move || {
            let exit_code = child.wait().ok().map(|status| status.exit_code());
            (listeners.on_exit)(exit_code);
        });

        Ok(Self {
            master: pty.master,
            writer,
            killer,
        })
    }

    pub fn write(&mut self, input: &[u8]) -> AppResult<()> {
        self.writer
            .write_all(input)
            .and_then(|()| self.writer.flush())
            .map_err(|error| AppError::pty_with_detail(PtyCode::WriteFailed, error.to_string()))
    }

    pub fn resize(&self, size: TerminalSize) -> AppResult<()> {
        self.master
            .resize(pty_size(size))
            .map_err(|error| AppError::pty_with_detail(PtyCode::ResizeFailed, error.to_string()))
    }
}

impl Drop for PtySession {
    fn drop(&mut self) {
        let _ = self.killer.kill();
    }
}

fn forward_output(mut reader: Box<dyn Read + Send>, on_output: Box<dyn FnMut(Vec<u8>) + Send>) {
    let (chunk_sender, chunks) = channel::<Vec<u8>>();

    thread::spawn(move || {
        let mut buffer = [0_u8; READ_BUFFER_BYTES];
        while let Ok(bytes_read) = reader.read(&mut buffer) {
            let reached_end = bytes_read == 0;
            if reached_end || chunk_sender.send(buffer[..bytes_read].to_vec()).is_err() {
                break;
            }
        }
    });
    thread::spawn(move || forward_in_batches(&chunks, on_output));
}

fn pty_size(size: TerminalSize) -> PtySize {
    PtySize {
        rows: size.rows.max(1),
        cols: size.columns.max(1),
        pixel_width: 0,
        pixel_height: 0,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::mpsc::{Receiver, Sender};
    use std::time::{Duration, Instant};

    const OUTPUT_TIMEOUT: Duration = Duration::from_secs(20);
    const SIZE: TerminalSize = TerminalSize {
        columns: 120,
        rows: 30,
    };

    const CURSOR_POSITION_QUERY: &str = "[6n";
    const CURSOR_POSITION_REPLY: &str = "[1;1R";

    #[cfg(windows)]
    const PRINT_VARIABLE: &str = "echo value=%M2F_TEST_VARIABLE%\r\n";
    #[cfg(not(windows))]
    const PRINT_VARIABLE: &str = "echo value=$M2F_TEST_VARIABLE\n";

    struct RunningSession {
        session: PtySession,
        output: Receiver<Vec<u8>>,
        exit: Receiver<Option<u32>>,
    }

    fn plain_shell() -> ShellCommand {
        if cfg!(windows) {
            ShellCommand::new("cmd.exe", &["/Q"])
        } else {
            ShellCommand::new("/bin/sh", &[])
        }
    }

    fn start(shell: &ShellCommand) -> AppResult<RunningSession> {
        let (output_sender, output): (Sender<Vec<u8>>, _) = channel();
        let (exit_sender, exit) = channel();
        let listeners = SessionListeners {
            on_output: Box::new(move |bytes| {
                let _ = output_sender.send(bytes);
            }),
            on_exit: Box::new(move |code| {
                let _ = exit_sender.send(code);
            }),
        };
        let environment = [("M2F_TEST_VARIABLE".to_string(), "from-the-app".to_string())];

        let session =
            PtySession::spawn(shell, &std::env::temp_dir(), &environment, SIZE, listeners)?;
        Ok(RunningSession {
            session,
            output,
            exit,
        })
    }

    fn wait_for_output(running: &mut RunningSession, expected: &str) -> String {
        let deadline = Instant::now() + OUTPUT_TIMEOUT;
        let mut seen = String::new();

        while !seen.contains(expected) && Instant::now() < deadline {
            let Ok(bytes) = running.output.recv_timeout(Duration::from_millis(100)) else {
                continue;
            };
            let text = String::from_utf8_lossy(&bytes);
            if text.contains(CURSOR_POSITION_QUERY) {
                running
                    .session
                    .write(CURSOR_POSITION_REPLY.as_bytes())
                    .expect("reply written");
            }
            seen.push_str(&text);
        }
        seen
    }

    #[test]
    fn runs_input_in_the_shell_with_the_extra_environment() {
        let mut running = start(&plain_shell()).expect("shell started");

        running
            .session
            .write(PRINT_VARIABLE.as_bytes())
            .expect("input written");

        let output = wait_for_output(&mut running, "value=from-the-app");
        assert!(output.contains("value=from-the-app"), "{output:?}");
    }

    #[test]
    fn accepts_a_new_size() {
        let running = start(&plain_shell()).expect("shell started");

        let resized = running.session.resize(TerminalSize {
            columns: 80,
            rows: 24,
        });

        assert_eq!(resized, Ok(()));
    }

    #[test]
    fn reports_the_exit_when_the_session_is_dropped() {
        let running = start(&plain_shell()).expect("shell started");
        let exit = running.exit;

        drop(running.session);

        assert!(exit.recv_timeout(OUTPUT_TIMEOUT).is_ok());
    }

    #[test]
    fn reports_a_shell_that_cannot_be_started() {
        let missing_shell = ShellCommand::new("this-shell-does-not-exist-anywhere", &[]);

        let result = start(&missing_shell).map(|_| ());

        assert!(matches!(
            result,
            Err(AppError::Pty {
                code: PtyCode::SpawnFailed,
                ..
            })
        ));
    }
}
