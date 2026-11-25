package com.vaibhavkumawat.vkcalc;

import android.content.Intent;
import android.content.pm.ShortcutInfo;
import android.content.pm.ShortcutManager;
import android.graphics.drawable.Icon;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;

import java.util.Arrays;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Local plugins must be registered before super.onCreate.
        registerPlugin(BackupFilePlugin.class);
        registerPlugin(SmsInboxPlugin.class);
        registerPlugin(BatterySettingsPlugin.class);
        registerPlugin(ReminderAlarmsPlugin.class);
        registerPlugin(SmsQueuePlugin.class);
        registerPlugin(AppLockPlugin.class);
        // Test-only message injection. The class exists only in the debug and qa builds (src/debug), so release skips this.
        try {
            registerPlugin(Class.forName("com.vaibhavkumawat.vkcalc.SmsDebugPlugin").asSubclass(com.getcapacitor.Plugin.class));
        } catch (ClassNotFoundException ignored) {
            // release build: no hook
        }
        // Before the notifications plugin starts and silently re-arms lost alarms: count them, so the app can say so (ReminderAlarmsPlugin).
        ReminderAlarmsPlugin.noteLost(this);
        super.onCreate(savedInstanceState);
        // "Hide Calc in recent apps": set before the first frame, so not even the launch is visible in the app switcher.
        AppLockPlugin.applySaved(this);
        addShortcuts();
    }

    /**
     * Long-press the Calc icon: Add expense, New note, Due (EVOLUTION-PLAN Q9). Each opens vkcalc://shortcut/<name>, which the
     * web app reads through @capacitor/app (src/lib/shortcuts.ts). Dynamic, not a res/xml file, so the QA copy (another
     * package name) gets shortcuts that open itself. Set on every start: cheap, and keeps labels in step with this version.
     */
    private void addShortcuts() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.N_MR1) return;
        try {
            ShortcutManager sm = getSystemService(ShortcutManager.class);
            if (sm == null) return;
            sm.setDynamicShortcuts(Arrays.asList(
                shortcut("add-expense", "Add expense", R.drawable.ic_shortcut_add),
                shortcut("new-note", "New note", R.drawable.ic_shortcut_note),
                shortcut("due", "Due", R.drawable.ic_shortcut_due)));
        } catch (Exception ignored) {
            // a launcher without shortcuts: nothing to do
        }
    }

    private ShortcutInfo shortcut(String id, String label, int icon) {
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse("vkcalc://shortcut/" + id), this, MainActivity.class);
        return new ShortcutInfo.Builder(this, id).setShortLabel(label).setLongLabel(label).setIcon(Icon.createWithResource(this, icon)).setIntent(i).build();
    }
}
