package com.experiencia.habtrack;

import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "FlowNative")
public class FlowNativePlugin extends Plugin {

    /**
     * Capacitor 9'un call.getDouble() metodu 64-bit JSON Long (Date.now() > 2^31) değerlerinde
     * null döndürdüğü için Number (Long, Double, Integer, Float) ve String tiplerinin tamamını
     * güvenle yakalayan yardımcı.
     */
    private static long extractTimestampMs(PluginCall call, String key) {
        JSObject data = call.getData();
        if (data == null) return -1L;
        Object raw = data.opt(key);
        if (raw instanceof Number) {
            return ((Number) raw).longValue();
        }
        if (raw instanceof String) {
            try {
                return (long) Double.parseDouble(((String) raw).trim());
            } catch (NumberFormatException ignored) {
            }
        }
        Long fallbackLong = call.getLong(key);
        if (fallbackLong != null) return fallbackLong;
        Double fallbackDouble = call.getDouble(key);
        if (fallbackDouble != null) return fallbackDouble.longValue();
        return -1L;
    }

    private static float extractFloat(PluginCall call, String key, float defaultVal) {
        JSObject data = call.getData();
        if (data != null) {
            Object raw = data.opt(key);
            if (raw instanceof Number) {
                return ((Number) raw).floatValue();
            }
            if (raw instanceof String) {
                try {
                    return Float.parseFloat(((String) raw).trim());
                } catch (NumberFormatException ignored) {
                }
            }
        }
        return defaultVal;
    }

    @PluginMethod
    public void initChannels(PluginCall call) {
        Context ctx = getContext();
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) {
            FlowAlarmReceiver.ensureCompleteChannel(nm);
        }
        call.resolve();
    }

    @PluginMethod
    public void startFlow(PluginCall call) {
        Context ctx = getContext();
        long endTimestampMs = extractTimestampMs(call, "endTimestampMs");
        if (endTimestampMs <= 0L) {
            call.reject("Invalid endTimestampMs");
            return;
        }

        String completeTitle = call.getString("completeTitle", "Akış tamamlandı");
        String completeBody = call.getString("completeBody", "Odak oturumu tamamlandı.");
        String ongoingTitle = call.getString("ongoingTitle", "AKIŞ AKTİF");
        String ongoingSubtitle = call.getString("ongoingSubtitle", "Derin odak oturumu");

        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) {
            FlowAlarmReceiver.ensureCompleteChannel(nm);
            nm.cancel(FlowAlarmReceiver.COMPLETE_NOTIFICATION_ID);
        }
        FlowAlarmReceiver.scheduleExactFlowAlarm(ctx, endTimestampMs, completeTitle, completeBody);

        Intent svc = new Intent(ctx, FlowTimerService.class);
        svc.setAction(FlowTimerService.ACTION_START_TIMER);
        svc.putExtra(FlowTimerService.EXTRA_END_TS, endTimestampMs);
        svc.putExtra(FlowTimerService.EXTRA_TITLE, ongoingTitle);
        svc.putExtra(FlowTimerService.EXTRA_SUBTITLE, ongoingSubtitle);
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                ContextCompat.startForegroundService(ctx, svc);
            } else {
                ctx.startService(svc);
            }
        } catch (Exception ignored) {
        }

        JSObject ret = new JSObject();
        ret.put("scheduled", true);
        ret.put("endTimestampMs", endTimestampMs);
        call.resolve(ret);
    }

    @PluginMethod
    public void cancelFlow(PluginCall call) {
        Context ctx = getContext();
        FlowAlarmReceiver.cancelExactFlowAlarm(ctx);

        Intent svc = new Intent(ctx, FlowTimerService.class);
        svc.setAction(FlowTimerService.ACTION_STOP_TIMER);
        try {
            ctx.startService(svc);
        } catch (Exception ignored) {
        }

        call.resolve();
    }

    @PluginMethod
    public void startSynth(PluginCall call) {
        Context ctx = getContext();
        String preset = call.getString("preset", "gamma-40hz");
        String label = call.getString("label", "AKUSTİK EŞİK");
        float volume = extractFloat(call, "volume", 0.42f);

        Intent svc = new Intent(ctx, FlowTimerService.class);
        svc.setAction(FlowTimerService.ACTION_START_SYNTH);
        svc.putExtra(FlowTimerService.EXTRA_SYNTH_PRESET, preset);
        svc.putExtra(FlowTimerService.EXTRA_AUDIO_LABEL, label);
        svc.putExtra(FlowTimerService.EXTRA_SYNTH_VOLUME, volume);
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                ContextCompat.startForegroundService(ctx, svc);
            } else {
                ctx.startService(svc);
            }
        } catch (Exception ignored) {
        }
        call.resolve();
    }

    @PluginMethod
    public void stopSynth(PluginCall call) {
        Context ctx = getContext();
        Intent svc = new Intent(ctx, FlowTimerService.class);
        svc.setAction(FlowTimerService.ACTION_STOP_SYNTH);
        try {
            ctx.startService(svc);
        } catch (Exception ignored) {
        }
        call.resolve();
    }

    @PluginMethod
    public void setSynthVolume(PluginCall call) {
        float volume = extractFloat(call, "volume", 0.42f);
        FlowTimerService.updateSynthVolumeDirect(volume);
        call.resolve();
    }
}
