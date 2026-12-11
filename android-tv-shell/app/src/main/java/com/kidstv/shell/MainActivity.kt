package com.kidstv.shell

import android.annotation.SuppressLint
import android.app.AlertDialog
import android.app.UiModeManager
import android.content.Context
import android.content.Intent
import android.content.res.Configuration
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Bundle
import android.text.InputType
import android.view.Gravity
import android.view.KeyEvent
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.ImageButton
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import org.json.JSONObject

class MainActivity : AppCompatActivity() {

    companion object {
        private const val PREFS_NAME = "kids_tv_prefs"
        private const val KEY_SERVER_URL = "tv_web_url"
        private const val DEFAULT_PHYSICAL_URL = "http://192.168.1.50:3000/tv"
        private const val DEFAULT_EMULATOR_URL = "http://10.0.2.2:3000/tv"
    }

    private lateinit var webView: WebView
    private lateinit var rootContainer: FrameLayout

    private val playerLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val data = result.data ?: return@registerForActivityResult
        val youtubeId = data.getStringExtra(PlayerActivity.EXTRA_YOUTUBE_ID) ?: return@registerForActivityResult
        val watchedSec = data.getIntExtra(PlayerActivity.EXTRA_WATCHED_SEC, 0)
        val completed = data.getBooleanExtra(PlayerActivity.EXTRA_COMPLETED, false)
        val quotedId = JSONObject.quote(youtubeId)
        webView.evaluateJavascript(
            "window.onNativeVideoEnded && window.onNativeVideoEnded($quotedId, $watchedSec, $completed);",
            null
        )
    }

    private fun isAndroidEmulator(): Boolean {
        return Build.FINGERPRINT.startsWith("generic")
            || Build.FINGERPRINT.startsWith("unknown")
            || Build.FINGERPRINT.contains("emulator")
            || Build.MODEL.contains("google_sdk")
            || Build.MODEL.contains("Emulator")
            || Build.MODEL.contains("Android SDK built for")
            || Build.MODEL.contains("sdk_gphone")
            || Build.HARDWARE.contains("goldfish")
            || Build.HARDWARE.contains("ranchu")
            || Build.PRODUCT.contains("sdk_gphone")
    }

    private fun isTelevisionDevice(): Boolean {
        val uiModeManager = getSystemService(Context.UI_MODE_SERVICE) as? UiModeManager
        return uiModeManager?.currentModeType == Configuration.UI_MODE_TYPE_TELEVISION
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        WindowCompat.setDecorFitsSystemWindows(window, false)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            window.attributes.layoutInDisplayCutoutMode =
                WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
        }

        val isTv = isTelevisionDevice()
        if (isTv) {
            WindowInsetsControllerCompat(window, window.decorView).apply {
                hide(WindowInsetsCompat.Type.systemBars())
                systemBarsBehavior =
                    WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            }
        } else {
            WindowInsetsControllerCompat(window, window.decorView).apply {
                isAppearanceLightStatusBars = true
                isAppearanceLightNavigationBars = true
            }
        }

        rootContainer = FrameLayout(this).apply {
            setBackgroundColor(Color.parseColor("#FFF8EC"))
        }

        webView = WebView(this).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.mediaPlaybackRequiresUserGesture = false
            settings.mixedContentMode = WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
            isFocusable = true
            isFocusableInTouchMode = true
            webViewClient = object : WebViewClient() {
                override fun onReceivedError(
                    view: WebView?,
                    request: WebResourceRequest?,
                    error: WebResourceError?
                ) {
                    if (request?.isForMainFrame == true) {
                        showOfflineFallbackHtml(
                            getSavedTvUrl(),
                            error?.description?.toString() ?: ""
                        )
                    }
                }
            }
            addJavascriptInterface(AndroidTvBridge(), "AndroidBridge")
        }

        rootContainer.addView(
            webView,
            FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
        )

        if (!isTv) {
            // Kid-safe discreet server settings button for phones/tablets (long-press only)
            val density = resources.displayMetrics.density
            val sizePx = (40 * density).toInt()
            val marginPx = (12 * density).toInt()
            val settingsBtn = ImageButton(this).apply {
                contentDescription = "長按設定伺服器位址"
                setImageResource(android.R.drawable.ic_menu_preferences)
                setColorFilter(Color.parseColor("#6E5D4F"))
                background = GradientDrawable().apply {
                    shape = GradientDrawable.OVAL
                    setColor(Color.parseColor("#CCFFFDF8"))
                    setStroke((1.5f * density).toInt(), Color.parseColor("#EEDBC0"))
                }
                setOnClickListener {
                    Toast.makeText(
                        this@MainActivity,
                        "請長按此按鈕以設定伺服器位址",
                        Toast.LENGTH_SHORT
                    ).show()
                }
                setOnLongClickListener {
                    showServerSettingsDialog()
                    true
                }
            }
            val btnParams = FrameLayout.LayoutParams(sizePx, sizePx, Gravity.TOP or Gravity.END).apply {
                topMargin = marginPx
                marginEnd = marginPx
            }
            rootContainer.addView(settingsBtn, btnParams)

            // Safe inset handling for Android 15+ edge-to-edge & camera cutouts on phones/tablets
            ViewCompat.setOnApplyWindowInsetsListener(rootContainer) { v, insets ->
                val safeBars = insets.getInsets(
                    WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
                )
                v.setPadding(safeBars.left, safeBars.top, safeBars.right, safeBars.bottom)
                insets
            }
        }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack()) {
                    webView.goBack()
                } else {
                    isEnabled = false
                    onBackPressedDispatcher.onBackPressed()
                }
            }
        })

        setContentView(rootContainer)
        webView.requestFocus()
        webView.loadUrl(getSavedTvUrl())
    }

    private fun getDefaultTvUrl(): String {
        return if (isAndroidEmulator()) DEFAULT_EMULATOR_URL else DEFAULT_PHYSICAL_URL
    }

    private fun getSavedTvUrl(): String {
        val prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        return prefs.getString(KEY_SERVER_URL, getDefaultTvUrl()) ?: getDefaultTvUrl()
    }

    private fun saveAndReloadTvUrl(rawUrl: String) {
        var normalized = rawUrl.trim()
        if (normalized.isEmpty()) return
        if (!normalized.startsWith("http://") && !normalized.startsWith("https://")) {
            normalized = "http://$normalized"
        }
        if (!normalized.endsWith("/tv") && !normalized.contains("/tv?")) {
            normalized = normalized.trimEnd('/') + "/tv"
        }
        getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_SERVER_URL, normalized)
            .apply()
        webView.loadUrl(normalized)
    }

    private fun showOfflineFallbackHtml(currentUrl: String, reason: String) {
        val safeUrl = currentUrl.replace("<", "&lt;").replace(">", "&gt;")
        val safeReason = reason.replace("<", "&lt;").replace(">", "&gt;")
        val html = """
            <!DOCTYPE html>
            <html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
            <style>
              body { background:#FFF8EC; color:#2B2118; font-family:sans-serif; display:flex; align-items:center; justify-content:center; min-height:100vh; margin:0; padding:24px; text-align:center; box-sizing:border-box; }
              .box { background:#FFFDF8; border:3px solid #EEDBC0; border-radius:28px; padding:32px; max-width:520px; width:100%; }
              h1 { margin:0 0 10px; font-size:24px; }
              p { color:#6E5D4F; font-size:15px; line-height:1.5; word-break:break-word; }
              .btns { margin-top:22px; display:flex; flex-wrap:wrap; gap:12px; justify-content:center; }
              button { font-size:16px; font-weight:bold; border:none; border-radius:16px; padding:13px 22px; cursor:pointer; }
              button:focus { outline:4px solid #F59E0B; transform:scale(1.03); }
              .primary { background:#EA580C; color:#fff; }
              .secondary { background:#FAEFDB; color:#2B2118; }
            </style></head>
            <body><div class="box">
              <h1>未能連線到 FableBox 伺服器</h1>
              <p>目前位址：<b>$safeUrl</b><br/>$safeReason</p>
              <div class="btns">
                <button class="primary" autofocus onclick="location.reload()">重新連線</button>
                <button class="secondary" onclick="window.AndroidBridge && window.AndroidBridge.openServerSettings()">設定伺服器位址</button>
              </div>
            </div></body></html>
        """.trimIndent()
        webView.loadDataWithBaseURL(null, html, "text/html", "utf-8", null)
    }

    private fun showServerSettingsDialog() {
        val container = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(48, 28, 48, 12)
        }
        val hint = TextView(this).apply {
            text = "輸入你電腦的區域網絡網址（模擬器請用 http://10.0.2.2:3000/tv，實機如 http://192.168.1.50:3000/tv）"
            textSize = 14f
        }
        val input = EditText(this).apply {
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_URI
            setText(getSavedTvUrl())
            setSelection(text.length)
        }
        container.addView(hint)
        container.addView(input)

        AlertDialog.Builder(this)
            .setTitle("設定 FableBox 伺服器位址")
            .setView(container)
            .setPositiveButton("儲存並連線") { _, _ ->
                saveAndReloadTvUrl(input.text.toString())
            }
            .setNegativeButton("取消", null)
            .show()
    }

    inner class AndroidTvBridge {
        @JavascriptInterface
        fun isTvShell(): Boolean = true

        @JavascriptInterface
        fun openServerSettings() {
            runOnUiThread { showServerSettingsDialog() }
        }

        @JavascriptInterface
        fun playVideo(streamUrl: String, title: String, youtubeId: String) {
            playVideoHd(streamUrl, "", title, youtubeId)
        }

        @JavascriptInterface
        fun playVideoHd(streamUrl: String, audioUrl: String, title: String, youtubeId: String) {
            runOnUiThread {
                val intent = Intent(this@MainActivity, PlayerActivity::class.java).apply {
                    putExtra(PlayerActivity.EXTRA_STREAM_URL, streamUrl)
                    putExtra(PlayerActivity.EXTRA_AUDIO_URL, audioUrl)
                    putExtra(PlayerActivity.EXTRA_TITLE, title)
                    putExtra(PlayerActivity.EXTRA_YOUTUBE_ID, youtubeId)
                }
                playerLauncher.launch(intent)
            }
        }
    }

    override fun onKeyDown(keyCode: Int, event: KeyEvent?): Boolean {
        if (keyCode == KeyEvent.KEYCODE_MENU) {
            showServerSettingsDialog()
            return true
        }
        return super.onKeyDown(keyCode, event)
    }
}
