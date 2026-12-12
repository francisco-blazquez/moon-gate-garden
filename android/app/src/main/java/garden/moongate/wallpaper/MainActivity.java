package garden.moongate.wallpaper;

import android.app.Activity;
import android.app.WallpaperManager;
import android.content.ActivityNotFoundException;
import android.content.ComponentName;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.widget.Toast;

/** Opens the garden full screen with its settings, and a button to set it as the wallpaper. */
public class MainActivity extends Activity {
    private WebView web;
    private SensorFeed feed;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(lp);
        }
        web = GardenWeb.create(this, this::recreate);
        web.addJavascriptInterface(new Bridge(), "GardenApp");
        setContentView(web);
        GardenWeb.load(web, "?app");
        feed = new SensorFeed(this, web);
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
        feed.start();
        web.evaluateJavascript("window.__wp&&__wp.vis(true)", null);
    }

    @Override
    protected void onPause() {
        feed.stop();
        web.evaluateJavascript("window.__wp&&__wp.vis(false)", null);
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        feed.stop();
        web.destroy();
        super.onDestroy();
    }

    private void chooseWallpaper() {
        Intent intent = new Intent(WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER)
                .putExtra(WallpaperManager.EXTRA_LIVE_WALLPAPER_COMPONENT,
                        new ComponentName(this, GardenWallpaperService.class));
        try {
            startActivity(intent);
        } catch (ActivityNotFoundException e) {
            try {
                startActivity(new Intent(WallpaperManager.ACTION_LIVE_WALLPAPER_CHOOSER));
            } catch (ActivityNotFoundException e2) {
                Toast.makeText(this, R.string.no_picker, Toast.LENGTH_LONG).show();
            }
        }
    }

    private final class Bridge {
        @JavascriptInterface
        public void setWallpaper() {
            runOnUiThread(MainActivity.this::chooseWallpaper);
        }
    }
}
