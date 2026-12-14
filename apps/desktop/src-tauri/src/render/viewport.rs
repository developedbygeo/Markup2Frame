use crate::error::{AppError, AppResult, RenderCode};

const MIN_WIDTH: u32 = 320;
const MAX_WIDTH: u32 = 3840;
const DEFAULT_HEIGHT: u32 = 900;
const MAX_VIEWPORTS: usize = 4;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Viewport {
    pub width: u32,
    pub height: u32,
}

impl Viewport {
    pub fn with_width(width: u32) -> AppResult<Self> {
        if (MIN_WIDTH..=MAX_WIDTH).contains(&width) {
            Ok(Self {
                width,
                height: DEFAULT_HEIGHT,
            })
        } else {
            Err(AppError::render(RenderCode::InvalidViewport, width))
        }
    }

    pub fn list(widths: &[u32]) -> AppResult<Vec<Self>> {
        let mut distinct_widths: Vec<u32> = Vec::new();
        for &width in widths {
            if !distinct_widths.contains(&width) {
                distinct_widths.push(width);
            }
        }

        match distinct_widths.len() {
            0 => Err(AppError::render(RenderCode::NoViewport, 0)),
            count if count > MAX_VIEWPORTS => {
                Err(AppError::render(RenderCode::TooManyViewports, 0))
            }
            _ => distinct_widths.into_iter().map(Self::with_width).collect(),
        }
    }

    pub fn window_size_on_display(self, display_scale: f64) -> (f64, f64) {
        (
            f64::from(self.width) / display_scale,
            f64::from(self.height) / display_scale,
        )
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn accepts_widths_from_phone_to_4k() {
        for width in [MIN_WIDTH, 1440, MAX_WIDTH] {
            assert_eq!(
                Viewport::with_width(width),
                Ok(Viewport {
                    width,
                    height: DEFAULT_HEIGHT
                })
            );
        }
    }

    #[test]
    fn rejects_widths_outside_the_supported_range() {
        for width in [0, MIN_WIDTH - 1, MAX_WIDTH + 1] {
            assert_eq!(
                Viewport::with_width(width),
                Err(AppError::render(RenderCode::InvalidViewport, width))
            );
        }
    }

    #[test]
    fn lists_each_width_once_in_the_order_given() {
        let widths: Vec<u32> = Viewport::list(&[1440, 390, 1440])
            .expect("viewports")
            .into_iter()
            .map(|viewport| viewport.width)
            .collect();

        assert_eq!(widths, [1440, 390]);
    }

    #[test]
    fn rejects_a_list_that_is_empty_too_long_or_has_a_bad_width() {
        assert_eq!(
            Viewport::list(&[]),
            Err(AppError::render(RenderCode::NoViewport, 0))
        );
        assert_eq!(
            Viewport::list(&[320, 390, 768, 1024, 1440]),
            Err(AppError::render(RenderCode::TooManyViewports, 0))
        );
        assert_eq!(
            Viewport::list(&[1440, 100]),
            Err(AppError::render(RenderCode::InvalidViewport, 100))
        );
    }

    #[test]
    fn shrinks_the_window_so_a_scaled_display_still_gives_the_requested_pixels() {
        let viewport = Viewport {
            width: 1440,
            height: 900,
        };

        assert_eq!(viewport.window_size_on_display(1.25), (1152.0, 720.0));
        assert_eq!(viewport.window_size_on_display(1.0), (1440.0, 900.0));
    }
}
