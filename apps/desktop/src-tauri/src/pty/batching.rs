use std::sync::mpsc::{Receiver, RecvTimeoutError};
use std::time::{Duration, Instant};

pub const BATCH_WINDOW: Duration = Duration::from_millis(16);

pub fn forward_in_batches(chunks: &Receiver<Vec<u8>>, mut deliver: impl FnMut(Vec<u8>)) {
    while let Ok(first_chunk) = chunks.recv() {
        let mut batch = first_chunk;
        let window_end = Instant::now() + BATCH_WINDOW;

        loop {
            let time_left = window_end.saturating_duration_since(Instant::now());
            match chunks.recv_timeout(time_left) {
                Ok(chunk) => batch.extend(chunk),
                Err(RecvTimeoutError::Timeout | RecvTimeoutError::Disconnected) => break,
            }
        }
        deliver(batch);
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::mpsc::channel;
    use std::thread;

    #[test]
    fn joins_chunks_that_arrive_within_one_window() {
        let (sender, chunks) = channel();
        for chunk in [b"one ".to_vec(), b"two ".to_vec(), b"three".to_vec()] {
            sender.send(chunk).expect("sent");
        }
        drop(sender);
        let mut batches = Vec::new();

        forward_in_batches(&chunks, |batch| batches.push(batch));

        assert_eq!(batches, [b"one two three".to_vec()]);
    }

    #[test]
    fn delivers_chunks_that_arrive_far_apart_separately() {
        let (sender, chunks) = channel();
        let producer = thread::spawn(move || {
            sender.send(b"first".to_vec()).expect("sent");
            thread::sleep(BATCH_WINDOW * 10);
            sender.send(b"second".to_vec()).expect("sent");
        });
        let mut batches = Vec::new();

        forward_in_batches(&chunks, |batch| batches.push(batch));
        producer.join().expect("producer finished");

        assert_eq!(batches, [b"first".to_vec(), b"second".to_vec()]);
    }

    #[test]
    fn delivers_nothing_when_there_was_no_output() {
        let (sender, chunks) = channel::<Vec<u8>>();
        drop(sender);
        let mut deliveries = 0;

        forward_in_batches(&chunks, |_| deliveries += 1);

        assert_eq!(deliveries, 0);
    }
}
