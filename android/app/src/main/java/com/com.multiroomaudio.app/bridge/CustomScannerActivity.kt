package com.multiroomaudio.app.bridge

import android.app.Activity
import android.content.pm.ActivityInfo
import android.os.Bundle
import android.view.View
import android.view.animation.Animation
import android.view.animation.TranslateAnimation
import android.widget.FrameLayout
import android.widget.TextView
import com.journeyapps.barcodescanner.CaptureManager
import com.journeyapps.barcodescanner.DecoratedBarcodeView
import com.multiroomaudio.app.R

/**
 * Custom Portrait QR Code Scanner Activity.
 * Strictly locks device orientation to Portrait without Activity screen flipping.
 * Renders a centered GPay/PhonePe style square scanning target frame, dark transparent dim overlay,
 * four accent corner brackets, an animated scanning line, and flashlight / back controls.
 */
class CustomScannerActivity : Activity() {
    private lateinit var capture: CaptureManager
    private lateinit var barcodeScannerView: DecoratedBarcodeView
    private var isFlashOn = false

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // 1. Strictly lock Activity orientation to Portrait
        requestedOrientation = ActivityInfo.SCREEN_ORIENTATION_PORTRAIT

        setContentView(R.layout.activity_custom_scanner)

        barcodeScannerView = findViewById(R.id.zxing_barcode_scanner)

        // Hide default ZXing ViewfinderView to use custom GPay overlay
        barcodeScannerView.viewFinder?.visibility = View.GONE

        // 2. Initialize CaptureManager
        capture = CaptureManager(this, barcodeScannerView)
        capture.initializeFromIntent(intent, savedInstanceState)
        capture.decode()

        // 3. Setup Back button
        findViewById<FrameLayout>(R.id.btn_back).setOnClickListener {
            finish()
        }

        // 4. Setup Flashlight toggle button
        val flashBtn = findViewById<FrameLayout>(R.id.btn_flash)
        val flashIcon = findViewById<TextView>(R.id.txt_flash_icon)

        flashBtn.setOnClickListener {
            if (isFlashOn) {
                barcodeScannerView.setTorchOff()
                isFlashOn = false
                flashIcon.alpha = 0.6f
            } else {
                barcodeScannerView.setTorchOn()
                isFlashOn = true
                flashIcon.alpha = 1.0f
            }
        }

        // 5. Start smooth scanning line animation strictly within the square box
        val scanLine = findViewById<View>(R.id.scan_line)
        val animation = TranslateAnimation(
            Animation.RELATIVE_TO_PARENT, 0f,
            Animation.RELATIVE_TO_PARENT, 0f,
            Animation.RELATIVE_TO_PARENT, 0f,
            Animation.RELATIVE_TO_PARENT, 0.90f
        ).apply {
            duration = 1800
            repeatCount = Animation.INFINITE
            repeatMode = Animation.REVERSE
        }
        scanLine.startAnimation(animation)
    }

    override fun onResume() {
        super.onResume()
        capture.onResume()
    }

    override fun onPause() {
        super.onPause()
        capture.onPause()
    }

    override fun onDestroy() {
        super.onDestroy()
        capture.onDestroy()
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        capture.onSaveInstanceState(outState)
    }

    override fun onRequestPermissionsResult(
        requestCode: Int,
        permissions: Array<out String>,
        grantResults: IntArray
    ) {
        capture.onRequestPermissionsResult(requestCode, permissions, grantResults)
    }
}
