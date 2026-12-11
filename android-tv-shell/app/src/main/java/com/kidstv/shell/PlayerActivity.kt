package com.kidstv.shell

import android.app.Activity
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.view.KeyEvent
import android.view.View
import android.view.WindowManager
import android.widget.TextView
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.annotation.OptIn
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.media3.common.MediaItem
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.common.util.UnstableApi
import androidx.media3.datasource.DefaultHttpDataSource
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.exoplayer.source.MergingMediaSource
import androidx.media3.exoplayer.source.ProgressiveMediaSource
import androidx.media3.ui.PlayerView

class PlayerActivity : AppCompatActivity() {

    companion object {
        const val EXTRA_STREAM_URL = "extra_stream_url"
        const val EXTRA_AUDIO_URL = "extra_audio_url"
        const val EXTRA_TITLE = "extra_title"
        const val EXTRA_YOUTUBE_ID = "extra_youtube_id"
        const val EXTRA_WATCHED_SEC = "extra_watched_sec"
        const val EXTRA_COMPLETED = "extra_completed"
    }

    private var player: ExoPlayer? = null
    private lateinit var playerView: PlayerView
    private lateinit var titleOverlay: TextView

    private val handler = Handler(Looper.getMainLooper())
    private val hideTitleRunnable = Runnable { titleOverlay.visibility = View.GONE }

    private var youtubeId: String = ""
    private var accumulatedPlayMs: Long = 0L
    private var playSegmentStartMs: Long? = null
    private var finishedReported = false

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        WindowCompat.setDecorFitsSystemWindows(window, false)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            window.attributes.layoutInDisplayCutoutMode =
                WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
        }
        WindowInsetsControllerCompat(window, window.decorView).apply {
            hide(WindowInsetsCompat.Type.systemBars())
            systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        }

        setContentView(R.layout.activity_player)
        playerView = findViewById(R.id.player_view)
        titleOverlay = findViewById(R.id.video_title_overlay)

        youtubeId = intent.getStringExtra(EXTRA_YOUTUBE_ID) ?: ""
        val title = intent.getStringExtra(EXTRA_TITLE) ?: ""
        if (title.isNotBlank()) {
            titleOverlay.text = title
            showTitleBriefly()
        }

        // Android 15+ Predictive Back & remote back uniform handling
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                finishWithWatchResult(completed = false)
            }
        })
    }

    private fun showTitleBriefly() {
        if (titleOverlay.text.isNullOrBlank()) return
        titleOverlay.visibility = View.VISIBLE
        handler.removeCallbacks(hideTitleRunnable)
        handler.postDelayed(hideTitleRunnable, 3500L)
    }

    @OptIn(UnstableApi::class)
    override fun onStart() {
        super.onStart()
        val streamUrl = intent.getStringExtra(EXTRA_STREAM_URL)
        val audioUrl = intent.getStringExtra(EXTRA_AUDIO_URL)
        if (streamUrl.isNullOrBlank()) {
            finishWithWatchResult(completed = false)
            return
        }

        val exoPlayer = ExoPlayer.Builder(this).build().also { p ->
            playerView.player = p

            if (!audioUrl.isNullOrBlank()) {
                val dataSourceFactory = DefaultHttpDataSource.Factory()
                val videoSource = ProgressiveMediaSource.Factory(dataSourceFactory)
                    .createMediaSource(MediaItem.fromUri(streamUrl))
                val audioSource = ProgressiveMediaSource.Factory(dataSourceFactory)
                    .createMediaSource(MediaItem.fromUri(audioUrl))
                p.setMediaSource(MergingMediaSource(videoSource, audioSource))
            } else {
                p.setMediaItem(MediaItem.fromUri(streamUrl))
            }

            p.addListener(object : Player.Listener {
                override fun onIsPlayingChanged(isPlaying: Boolean) {
                    val now = SystemClock.elapsedRealtime()
                    if (isPlaying) {
                        playSegmentStartMs = now
                    } else {
                        playSegmentStartMs?.let { start ->
                            accumulatedPlayMs += (now - start).coerceAtLeast(0L)
                        }
                        playSegmentStartMs = null
                    }
                }

                override fun onPlaybackStateChanged(playbackState: Int) {
                    // Auto-return to FableBox whitelist home immediately on end (no autoplay/recommendations)
                    if (playbackState == Player.STATE_ENDED) {
                        finishWithWatchResult(completed = true)
                    }
                }

                override fun onPlayerError(error: PlaybackException) {
                    Toast.makeText(
                        this@PlayerActivity,
                        "未能播放影片串流，請返回重試",
                        Toast.LENGTH_SHORT
                    ).show()
                    finishWithWatchResult(completed = false)
                }
            })
            p.prepare()
            p.playWhenReady = true
        }
        player = exoPlayer
    }

    private fun finishWithWatchResult(completed: Boolean) {
        if (finishedReported) return
        finishedReported = true

        val now = SystemClock.elapsedRealtime()
        playSegmentStartMs?.let { start ->
            accumulatedPlayMs += (now - start).coerceAtLeast(0L)
        }
        playSegmentStartMs = null

        val watchedSec = (accumulatedPlayMs / 1000L).toInt().coerceAtLeast(0)
        val resultIntent = Intent().apply {
            putExtra(EXTRA_YOUTUBE_ID, youtubeId)
            putExtra(EXTRA_WATCHED_SEC, watchedSec)
            putExtra(EXTRA_COMPLETED, completed)
        }
        setResult(Activity.RESULT_OK, resultIntent)
        finish()
    }

    override fun onKeyDown(keyCode: Int, event: KeyEvent?): Boolean {
        val p = player ?: return super.onKeyDown(keyCode, event)
        return when (keyCode) {
            KeyEvent.KEYCODE_DPAD_CENTER, KeyEvent.KEYCODE_ENTER, KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE -> {
                if (p.isPlaying) p.pause() else p.play()
                showTitleBriefly()
                true
            }
            KeyEvent.KEYCODE_DPAD_RIGHT, KeyEvent.KEYCODE_MEDIA_FAST_FORWARD -> {
                p.seekTo((p.currentPosition + 10_000L).coerceAtMost(p.duration.coerceAtLeast(0L)))
                showTitleBriefly()
                true
            }
            KeyEvent.KEYCODE_DPAD_LEFT, KeyEvent.KEYCODE_MEDIA_REWIND -> {
                p.seekTo((p.currentPosition - 10_000L).coerceAtLeast(0L))
                showTitleBriefly()
                true
            }
            else -> super.onKeyDown(keyCode, event)
        }
    }

    override fun onStop() {
        super.onStop()
        handler.removeCallbacks(hideTitleRunnable)
        playerView.player = null
        player?.release()
        player = null
    }
}
