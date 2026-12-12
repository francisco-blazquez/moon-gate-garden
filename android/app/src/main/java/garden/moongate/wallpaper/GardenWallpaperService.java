package garden.moongate.wallpaper;

import android.app.Presentation;
import android.graphics.drawable.ColorDrawable;
import android.hardware.display.DisplayManager;
import android.hardware.display.VirtualDisplay;
import android.service.wallpaper.WallpaperService;
import android.util.Log;
import android.view.SurfaceHolder;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.WebView;

/**
 * The live wallpaper. The garden page runs in a WebView shown on a private virtual display whose
 * output is the wallpaper's own surface, so the 3D scene renders straight onto the home screen.
 */
public class GardenWallpaperService extends WallpaperService {
    private static final String TAG = "MoonGateGarden";

    @Override
    public Engine onCreateEngine() {
        return new GardenEngine();
    }

    private final class GardenEngine extends Engine {
        private VirtualDisplay display;
        private Presentation presentation;
        private WebView web;
        private SensorFeed feed;
        private boolean visible;
        private int width, height;

        @Override
        public void onCreate(SurfaceHolder holder) {
            super.onCreate(holder);
            setTouchEventsEnabled(false);
        }

        @Override
        public void onSurfaceChanged(SurfaceHolder holder, int format, int w, int h) {
            super.onSurfaceChanged(holder, format, w, h);
            width = w;
            height = h;
            int dpi = getResources().getDisplayMetrics().densityDpi;
            if (display == null) {
                DisplayManager dm = (DisplayManager) getSystemService(DISPLAY_SERVICE);
                display = dm.createVirtualDisplay("moon-gate-garden", w, h, dpi, holder.getSurface(), 0);
                show();
            } else {
                display.setSurface(holder.getSurface());
                display.resize(w, h, dpi);
            }
        }

        @Override
        public void onSurfaceDestroyed(SurfaceHolder holder) {
            if (display != null) display.setSurface(null);
            super.onSurfaceDestroyed(holder);
        }

        @Override
        public void onVisibilityChanged(boolean v) {
            visible = v;
            if (web == null) return;
            if (v) {
                web.onResume();
                feed.start();
                web.evaluateJavascript("window.__wp&&(__wp.reload(),__wp.vis(true))", null);
            } else {
                feed.stop();
                web.evaluateJavascript("window.__wp&&__wp.vis(false)", null);
                web.onPause();
            }
        }

        @Override
        public void onDestroy() {
            closeWeb();
            if (display != null) {
                display.release();
                display = null;
            }
            super.onDestroy();
        }

        private void show() {
            try {
                presentation = new Presentation(GardenWallpaperService.this, display.getDisplay());
                Window win = presentation.getWindow();
                if (win != null) {
                    win.setFlags(WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED,
                            WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED);
                    win.addFlags(WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
                            | WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE);
                    win.setBackgroundDrawable(new ColorDrawable(0xFF04060A));
                }
                web = GardenWeb.create(presentation.getContext(), this::restart);
                presentation.setContentView(web, new ViewGroup.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
                if (win != null) win.setLayout(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT);
                presentation.show();
                GardenWeb.load(web, "?app&wallpaper");
                feed = new SensorFeed(GardenWallpaperService.this, web);
                if (visible) feed.start();
                else web.onPause();
            } catch (RuntimeException e) {
                Log.e(TAG, "Could not show the garden", e);
                closeWeb();
            }
        }

        /** The WebView's renderer died: replace the WebView with a fresh one. */
        private void restart() {
            closeWeb();
            if (display != null) show();
        }

        private void closeWeb() {
            if (feed != null) feed.stop();
            feed = null;
            if (presentation != null) {
                try {
                    presentation.dismiss();
                } catch (RuntimeException ignored) {
                }
                presentation = null;
            }
            if (web != null) {
                web.destroy();
                web = null;
            }
        }
    }
}
