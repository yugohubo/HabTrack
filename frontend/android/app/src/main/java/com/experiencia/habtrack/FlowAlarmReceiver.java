package com.experiencia.habtrack;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import androidx.core.app.NotificationCompat;

public class FlowAlarmReceiver extends BroadcastReceiver {

    public static final String PREFS_NAME = "habtrack_flow_native_prefs";
    public static final String KEY_END_TS = "end_timestamp_ms";
    public static final String KEY_TITLE = "complete_title";
    public static final String KEY_BODY = "complete_body";

    public static final String ACTION_FLOW_COMPLETE = "com.experiencia.habtrack.ACTION_FLOW_COMPLETE";
    public static final String COMPLETE_CHANNEL_ID = "habtrack_flow_complete_v2";
    public static final int COMPLETE_NOTIFICATION_ID = 4202;
    public static final int ALARM_REQUEST_CODE = 4202;

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null || intent.getAction() == null) return;
        String action = intent.getAction();

        if (Intent.ACTION_BOOT_COMPLETED.equals(action) ||
            "android.intent.action.LOCKED_BOOT_COMPLETED".equals(action)) {
            restoreAlarmAfterBoot(context);
            return;
        }

        if (ACTION_FLOW_COMPLETE.equals(action)) {
            handleFlowCompleted(context, intent);
        }
    }

    private void restoreAlarmAfterBoot(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        long endTs = prefs.getLong(KEY_END_TS, 0L);
        if (endTs > System.currentTimeMillis() + 1000L) {
            String title = prefs.getString(KEY_TITLE, "Akış tamamlandı");
            String body = prefs.getString(KEY_BODY, "Odak oturumu tamamlandı.");
            scheduleExactFlowAlarm(context, endTs, title, body);
        } else if (endTs > 0L) {
            prefs.edit().remove(KEY_END_TS).apply();
        }
    }

    private void handleFlowCompleted(Context context, Intent intent) {
        PowerManager pm = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
        PowerManager.WakeLock wl = null;
        if (pm != null) {
            wl = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "HabTrack:FlowCompleteWake");
            wl.acquire(4500L);
        }

        try {
            SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            String title = intent.getStringExtra(KEY_TITLE);
            String body = intent.getStringExtra(KEY_BODY);
            if (title == null || title.isEmpty()) {
                title = prefs.getString(KEY_TITLE, "Akış tamamlandı");
            }
            if (body == null || body.isEmpty()) {
                body = prefs.getString(KEY_BODY, "Odak oturumu tamamlandı.");
            }

            prefs.edit().remove(KEY_END_TS).apply();

            // Aktif sayaç foreground servisini sonlandır (yalnızca ses açık değilse)
            FlowTimerService.onTimerCompletedFromAlarm(context);

            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;

            ensureCompleteChannel(nm);

            Intent openIntent = new Intent(context, MainActivity.class);
            openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            int piFlags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                piFlags |= PendingIntent.FLAG_IMMUTABLE;
            }
            PendingIntent contentPi = PendingIntent.getActivity(context, 4210, openIntent, piFlags);

            NotificationCompat.Builder builder = new NotificationCompat.Builder(context, COMPLETE_CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_stat_habtrack)
                .setContentTitle(title)
                .setContentText(body)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setCategory(NotificationCompat.CATEGORY_REMINDER)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setAutoCancel(true)
                .setDefaults(Notification.DEFAULT_ALL)
                .setVibrate(new long[]{0L, 260L, 130L, 360L})
                .setContentIntent(contentPi);

            nm.notify(COMPLETE_NOTIFICATION_ID, builder.build());
        } finally {
            if (wl != null && wl.isHeld()) {
                try {
                    wl.release();
                } catch (Exception ignored) {
                }
            }
        }
    }

    public static void ensureCompleteChannel(NotificationManager nm) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            if (nm.getNotificationChannel(COMPLETE_CHANNEL_ID) != null) return;

            NotificationChannel ch = new NotificationChannel(
                COMPLETE_CHANNEL_ID,
                "HabTrack Akış Bildirimleri",
                NotificationManager.IMPORTANCE_HIGH
            );
            ch.setDescription("Odak akışı tamamlandığında anlık bildirim verir");
            ch.enableVibration(true);
            ch.setVibrationPattern(new long[]{0L, 260L, 130L, 360L});
            ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);

            Uri defaultSound = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);
            if (defaultSound != null) {
                AudioAttributes attrs = new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_NOTIFICATION)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build();
                ch.setSound(defaultSound, attrs);
            }
            nm.createNotificationChannel(ch);
        }
    }

    public static void scheduleExactFlowAlarm(
        Context context,
        long endTimestampMs,
        String title,
        String body
    ) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit()
            .putLong(KEY_END_TS, endTimestampMs)
            .putString(KEY_TITLE, title)
            .putString(KEY_BODY, body)
            .apply();

        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;

        Intent receiverIntent = new Intent(context, FlowAlarmReceiver.class);
        receiverIntent.setAction(ACTION_FLOW_COMPLETE);
        receiverIntent.putExtra(KEY_TITLE, title);
        receiverIntent.putExtra(KEY_BODY, body);

        int bFlags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            bFlags |= PendingIntent.FLAG_IMMUTABLE;
        }
        PendingIntent operationPi = PendingIntent.getBroadcast(
            context,
            ALARM_REQUEST_CODE,
            receiverIntent,
            bFlags
        );

        Intent showIntent = new Intent(context, MainActivity.class);
        showIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent showPi = PendingIntent.getActivity(context, 4211, showIntent, bFlags);

        try {
            // setAlarmClock Doze modundan ve OEM uyku gecikmelerinden %100 muaftır
            AlarmManager.AlarmClockInfo clockInfo = new AlarmManager.AlarmClockInfo(endTimestampMs, showPi);
            am.setAlarmClock(clockInfo, operationPi);
        } catch (SecurityException se) {
            try {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, endTimestampMs, operationPi);
            } catch (SecurityException se2) {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, endTimestampMs, operationPi);
            }
        }
    }

    public static void cancelExactFlowAlarm(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit().remove(KEY_END_TS).apply();

        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;

        Intent receiverIntent = new Intent(context, FlowAlarmReceiver.class);
        receiverIntent.setAction(ACTION_FLOW_COMPLETE);
        int bFlags = PendingIntent.FLAG_NO_CREATE;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            bFlags |= PendingIntent.FLAG_IMMUTABLE;
        }
        PendingIntent existing = PendingIntent.getBroadcast(
            context,
            ALARM_REQUEST_CODE,
            receiverIntent,
            bFlags
        );
        if (existing != null) {
            am.cancel(existing);
            existing.cancel();
        }
    }
}
