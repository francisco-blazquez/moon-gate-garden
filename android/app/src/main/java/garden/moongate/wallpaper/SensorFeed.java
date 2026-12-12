package garden.moongate.wallpaper;

import android.content.Context;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.hardware.display.DisplayManager;
import android.view.Display;
import android.webkit.WebView;

/**
 * Reads the phone's fused gyroscope and accelerometer orientation (game rotation vector) and its
 * linear acceleration, and hands them to the page, so the page does not depend on the WebView
 * delivering motion events.
 */
final class SensorFeed implements SensorEventListener {
    private final SensorManager sensors;
    private final DisplayManager displays;
    private final WebView web;
    private final float[] rot = new float[9];
    private final StringBuilder js = new StringBuilder(256);
    private float ax, ay;
    private boolean running;

    SensorFeed(Context context, WebView web) {
        this.sensors = (SensorManager) context.getSystemService(Context.SENSOR_SERVICE);
        this.displays = (DisplayManager) context.getSystemService(Context.DISPLAY_SERVICE);
        this.web = web;
    }

    void start() {
        if (running || sensors == null) return;
        running = true;
        Sensor orientation = sensors.getDefaultSensor(Sensor.TYPE_GAME_ROTATION_VECTOR);
        if (orientation == null) orientation = sensors.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR);
        if (orientation != null) sensors.registerListener(this, orientation, SensorManager.SENSOR_DELAY_GAME);
        Sensor accel = sensors.getDefaultSensor(Sensor.TYPE_LINEAR_ACCELERATION);
        if (accel != null) sensors.registerListener(this, accel, SensorManager.SENSOR_DELAY_GAME);
    }

    void stop() {
        if (!running) return;
        running = false;
        sensors.unregisterListener(this);
    }

    @Override
    public void onSensorChanged(SensorEvent event) {
        if (event.sensor.getType() == Sensor.TYPE_LINEAR_ACCELERATION) {
            ax = event.values[0];
            ay = event.values[1];
            return;
        }
        float[] v = event.values;
        if (v.length > 4) v = new float[] {v[0], v[1], v[2], v[3]};
        SensorManager.getRotationMatrixFromVector(rot, v);
        int degrees = 0;
        Display display = displays == null ? null : displays.getDisplay(Display.DEFAULT_DISPLAY);
        if (display != null) degrees = display.getRotation() * 90;
        js.setLength(0);
        js.append("window.__wp&&__wp.o([");
        for (int i = 0; i < 9; i++) {
            if (i > 0) js.append(',');
            js.append(rot[i]);
        }
        js.append("],").append(degrees).append(',').append(ax).append(',').append(ay).append(')');
        web.evaluateJavascript(js.toString(), null);
    }

    @Override
    public void onAccuracyChanged(Sensor sensor, int accuracy) {}
}
