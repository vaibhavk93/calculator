package com.vaibhavkumawat.vkcalc;

import android.app.Activity;
import android.app.KeyguardManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.hardware.biometrics.BiometricManager;
import android.hardware.biometrics.BiometricPrompt;
import android.util.Log;
import android.os.Build;
import android.os.CancellationSignal;
import android.view.WindowManager;

import androidx.activity.result.ActivityResult;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * App lock and "hide in recent apps" (EVOLUTION-PLAN Q4). Uses only the Android framework, no extra library:
 * - Android 10+: the system BiometricPrompt, which offers the fingerprint/face AND the phone's PIN, pattern or password.
 * - Android 7-9: the system "confirm your screen lock" screen (KeyguardManager).
 * Calc never sees a fingerprint or a PIN: the system says only "it was the owner" or "it was not".
 *
 * "Hide in recent apps" is FLAG_SECURE: the app switcher shows a blank card and screenshots are blocked. The choice is also
 * kept natively (SharedPreferences) so MainActivity can set it before the first frame, not after the web app loads.
 */
@CapacitorPlugin(name = "AppLock")
public class AppLockPlugin extends Plugin {
    private static final String TAG = "CalcAppLock";
    static final String PREFS = "calc_privacy";
    static final String HIDE_KEY = "blankInRecents";

    /** Called by MainActivity before anything is drawn. */
    static void applySaved(Activity a) {
        if (a.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getBoolean(HIDE_KEY, false)) {
            a.getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        }
    }

    /** secure: the phone has a screen lock (without one there is nothing to check against). */
    @PluginMethod
    public void status(PluginCall call) {
        KeyguardManager km = (KeyguardManager) getContext().getSystemService(Context.KEYGUARD_SERVICE);
        JSObject out = new JSObject();
        out.put("secure", km != null && km.isDeviceSecure());
        call.resolve(out);
    }

    @PluginMethod
    public void authenticate(PluginCall call) {
        String title = call.getString("title", "Unlock Calc");
        KeyguardManager km = (KeyguardManager) getContext().getSystemService(Context.KEYGUARD_SERVICE);
        if (km == null || !km.isDeviceSecure()) {
            resolve(call, false, "no-lock");
            return;
        }
        Activity activity = getActivity();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            activity.runOnUiThread(() -> {
                BiometricPrompt.Builder b = new BiometricPrompt.Builder(activity).setTitle(title);
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                    b.setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_WEAK | BiometricManager.Authenticators.DEVICE_CREDENTIAL);
                } else {
                    b.setDeviceCredentialAllowed(true);
                }
                try {
                    b.build().authenticate(new CancellationSignal(), activity.getMainExecutor(), new BiometricPrompt.AuthenticationCallback() {
                        @Override
                        public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result) {
                            resolve(call, true, null);
                        }

                        @Override
                        public void onAuthenticationError(int code, CharSequence msg) {
                            // Cancelled, too many tries, or the prompt was dismissed: stay locked, the screen offers "Unlock" again.
                            // The code is logged (never the user's data) so a prompt that fails on one phone can be diagnosed.
                            Log.w(TAG, "prompt error " + code + ": " + msg);
                            resolve(call, false, "cancelled");
                        }
                        // onAuthenticationFailed (a finger that did not match) is not final: the prompt stays up.
                    });
                } catch (Exception e) {
                    Log.w(TAG, "prompt could not start", e);
                    resolve(call, false, "error");
                }
            });
            return;
        }
        Intent i = km.createConfirmDeviceCredentialIntent(title, null);
        if (i == null) {
            resolve(call, false, "no-lock");
            return;
        }
        startActivityForResult(call, i, "confirmResult");
    }

    @ActivityCallback
    private void confirmResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        resolve(call, result.getResultCode() == Activity.RESULT_OK, result.getResultCode() == Activity.RESULT_OK ? null : "cancelled");
    }

    @PluginMethod
    public void setHidden(PluginCall call) {
        boolean on = Boolean.TRUE.equals(call.getBoolean("on", false));
        SharedPreferences p = getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        p.edit().putBoolean(HIDE_KEY, on).apply();
        getActivity().runOnUiThread(() -> {
            if (on) getActivity().getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
            else getActivity().getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
            call.resolve();
        });
    }

    private static void resolve(PluginCall call, boolean ok, String reason) {
        JSObject out = new JSObject();
        out.put("ok", ok);
        if (reason != null) out.put("reason", reason);
        call.resolve(out);
    }
}
