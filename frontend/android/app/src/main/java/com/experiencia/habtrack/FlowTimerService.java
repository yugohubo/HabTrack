package com.experiencia.habtrack;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;

/**
 * Aktif odak sayacı veya çevrimdışı frekans sesi çalışırken:
 * 1) Kilit ekranında sessiz canlı geri sayım (Chronometer) gösterir,
 * 2) NativeGaplessSynth (AudioTrack) ile sıfır döngü boşluklu ve sıfır bozulmalı
 *    çevrimdışı frekans sesi çalar.
 */
public class FlowTimerService extends Service {

    public static final String ACTION_START_TIMER = "com.experiencia.habtrack.ACTION_START_TIMER";
    public static final String ACTION_STOP_TIMER = "com.experiencia.habtrack.ACTION_STOP_TIMER";
    public static final String ACTION_START_SYNTH = "com.experiencia.habtrack.ACTION_START_SYNTH";
    public static final String ACTION_STOP_SYNTH = "com.experiencia.habtrack.ACTION_STOP_SYNTH";
    public static final String ACTION_TIMER_FINISHED = "com.experiencia.habtrack.ACTION_TIMER_FINISHED";

    public static final String EXTRA_END_TS = "extra_end_ts";
    public static final String EXTRA_TITLE = "extra_title";
    public static final String EXTRA_SUBTITLE = "extra_subtitle";
    public static final String EXTRA_AUDIO_LABEL = "extra_audio_label";
    public static final String EXTRA_SYNTH_PRESET = "extra_synth_preset";
    public static final String EXTRA_SYNTH_VOLUME = "extra_synth_volume";

    private static final String ONGOING_CHANNEL_ID = "habtrack_flow_ongoing_v1";
    private static final int ONGOING_NOTIFICATION_ID = 4203;

    private static final NativeGaplessSynth SYNTH = new NativeGaplessSynth();

    private PowerManager.WakeLock wakeLock;
    private boolean timerActive = false;
    private long timerEndTs = 0L;
    private String timerTitle = "AKIŞ AKTİF";
    private String timerSubtitle = "Derin odak oturumu";

    private boolean audioActive = false;
    private String audioLabel = "AKUSTİK EŞİK";

    public static void updateSynthVolumeDirect(float volume) {
        SYNTH.setVolume(volume);
    }

    public static void onTimerCompletedFromAlarm(Context context) {
        SYNTH.stop();
        Intent i = new Intent(context, FlowTimerService.class);
        i.setAction(ACTION_TIMER_FINISHED);
        try {
            context.startService(i);
        } catch (Exception ignored) {
        }
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null || intent.getAction() == null) {
            if (!timerActive && !audioActive) {
                stopSelfClean();
            }
            return START_NOT_STICKY;
        }

        String action = intent.getAction();
        if (ACTION_START_TIMER.equals(action)) {
            timerActive = true;
            timerEndTs = intent.getLongExtra(EXTRA_END_TS, System.currentTimeMillis() + 60_000L);
            String t = intent.getStringExtra(EXTRA_TITLE);
            String s = intent.getStringExtra(EXTRA_SUBTITLE);
            if (t != null && !t.isEmpty()) timerTitle = t;
            if (s != null && !s.isEmpty()) timerSubtitle = s;
            promoteForegroundAndLock();
        } else if (ACTION_STOP_TIMER.equals(action)) {
            timerActive = false;
            timerEndTs = 0L;
            if (audioActive) {
                promoteForegroundAndLock();
            } else {
                stopSelfClean();
            }
        } else if (ACTION_TIMER_FINISHED.equals(action)) {
            timerActive = false;
            timerEndTs = 0L;
            audioActive = false;
            SYNTH.stop();
            stopSelfClean();
        } else if (ACTION_START_SYNTH.equals(action)) {
            String preset = intent.getStringExtra(EXTRA_SYNTH_PRESET);
            String lbl = intent.getStringExtra(EXTRA_AUDIO_LABEL);
            float vol = intent.getFloatExtra(EXTRA_SYNTH_VOLUME, 0.42f);
            if (lbl != null && !lbl.isEmpty()) audioLabel = lbl;

            if (preset == null || "silent".equals(preset)) {
                audioActive = false;
                SYNTH.stop();
                if (timerActive) {
                    promoteForegroundAndLock();
                } else {
                    stopSelfClean();
                }
            } else {
                audioActive = true;
                promoteForegroundAndLock();
                SYNTH.start(preset, vol);
            }
        } else if (ACTION_STOP_SYNTH.equals(action)) {
            audioActive = false;
            SYNTH.stop();
            if (timerActive) {
                promoteForegroundAndLock();
            } else {
                stopSelfClean();
            }
        }

        return START_STICKY;
    }

    private void promoteForegroundAndLock() {
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            if (nm.getNotificationChannel(ONGOING_CHANNEL_ID) == null) {
                NotificationChannel ch = new NotificationChannel(
                    ONGOING_CHANNEL_ID,
                    "HabTrack Aktif Akış Durumu",
                    NotificationManager.IMPORTANCE_LOW
                );
                ch.setDescription("Odak sayacı ve frekans sesi çalışırken sessiz durum bilgisi gösterir");
                ch.setSound(null, null);
                ch.enableVibration(false);
                ch.setShowBadge(false);
                nm.createNotificationChannel(ch);
            }
        }

        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int piFlags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            piFlags |= PendingIntent.FLAG_IMMUTABLE;
        }
        PendingIntent contentPi = PendingIntent.getActivity(this, 4212, openIntent, piFlags);

        String displayTitle = timerActive ? timerTitle : ("AKUSTİK AKTİF // " + audioLabel);
        String displayBody = timerActive
            ? (audioActive ? (timerSubtitle + " • " + audioLabel) : timerSubtitle)
            : "Sıfır-boşluklu saf frekans sentezi çalışıyor";

        NotificationCompat.Builder builder = new NotificationCompat.Builder(this, ONGOING_CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_stat_habtrack)
            .setContentTitle(displayTitle)
            .setContentText(displayBody)
            .setOngoing(true)
            .setSilent(true)
            .setOnlyAlertOnce(true)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setContentIntent(contentPi);

        if (timerActive && timerEndTs > System.currentTimeMillis()) {
            builder.setWhen(timerEndTs);
            builder.setShowWhen(true);
            builder.setUsesChronometer(true);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                builder.setChronometerCountDown(true);
            }
        }

        Notification notif = builder.build();

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                startForeground(
                    ONGOING_NOTIFICATION_ID,
                    notif,
                    ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
                );
            } else {
                startForeground(ONGOING_NOTIFICATION_ID, notif);
            }
        } catch (Exception e) {
            try {
                startForeground(ONGOING_NOTIFICATION_ID, notif);
            } catch (Exception ignored) {
            }
        }

        acquireWakeLockSafe();
    }

    private void acquireWakeLockSafe() {
        PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
        if (pm == null) return;
        releaseWakeLockSafe();

        long maxHoldMs = timerActive && timerEndTs > System.currentTimeMillis()
            ? Math.max(60_000L, (timerEndTs - System.currentTimeMillis()) + 30_000L)
            : 3L * 60L * 60L * 1000L;

        wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "HabTrack:FlowActiveLock");
        wakeLock.setReferenceCounted(false);
        wakeLock.acquire(maxHoldMs);
    }

    private void releaseWakeLockSafe() {
        if (wakeLock != null && wakeLock.isHeld()) {
            try {
                wakeLock.release();
            } catch (Exception ignored) {
            }
        }
        wakeLock = null;
    }

    private void stopSelfClean() {
        SYNTH.stop();
        releaseWakeLockSafe();
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                stopForeground(STOP_FOREGROUND_REMOVE);
            } else {
                stopForeground(true);
            }
        } catch (Exception ignored) {
        }
        stopSelf();
    }

    @Override
    public void onDestroy() {
        SYNTH.stop();
        releaseWakeLockSafe();
        super.onDestroy();
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
