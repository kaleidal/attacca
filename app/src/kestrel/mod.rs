//! Luft's desktop: the colours it builds from the wallpaper and the shape of its windows.

mod corners;
mod palette;

pub use corners::square_corners;
pub use palette::{Palette, palette};

pub fn follow() {
    let runtime = sabine::async_runtime();
    runtime.spawn(palette::follow());
    runtime.spawn(corners::follow());
}
