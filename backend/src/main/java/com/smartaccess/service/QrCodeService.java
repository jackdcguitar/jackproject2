package com.smartaccess.service;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.EncodeHintType;
import com.google.zxing.WriterException;
import com.google.zxing.client.j2se.MatrixToImageWriter;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import com.google.zxing.qrcode.decoder.ErrorCorrectionLevel;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;

/**
 * QR Code 生成服務
 */
@Slf4j
@Service
public class QrCodeService {

    /**
     * 生成 QR Code 圖片
     *
     * @param data   要編碼的數據
     * @param width  圖片寬度
     * @param height 圖片高度
     * @return QR Code 圖片的字節數組
     */
    public byte[] generateQRCodeImage(String data, int width, int height) {
        log.info("生成 QR Code: data={}, size={}x{}", data, width, height);

        try {
            // 設定 QR Code 參數
            Map<EncodeHintType, Object> hints = new HashMap<>();
            hints.put(EncodeHintType.CHARACTER_SET, "UTF-8");
            hints.put(EncodeHintType.ERROR_CORRECTION, ErrorCorrectionLevel.H); // 高容錯率
            hints.put(EncodeHintType.MARGIN, 1); // 邊距

            // 生成 QR Code 矩陣
            QRCodeWriter qrCodeWriter = new QRCodeWriter();
            BitMatrix bitMatrix = qrCodeWriter.encode(data, BarcodeFormat.QR_CODE, width, height, hints);

            // 將矩陣轉換為圖片字節數組
            ByteArrayOutputStream outputStream = new ByteArrayOutputStream();
            MatrixToImageWriter.writeToStream(bitMatrix, "PNG", outputStream);

            byte[] imageBytes = outputStream.toByteArray();
            log.info("QR Code 生成成功: size={} bytes", imageBytes.length);

            return imageBytes;

        } catch (WriterException e) {
            log.error("生成 QR Code 失敗: 編碼錯誤", e);
            throw new RuntimeException("生成 QR Code 失敗: 編碼錯誤", e);
        } catch (IOException e) {
            log.error("生成 QR Code 失敗: IO 錯誤", e);
            throw new RuntimeException("生成 QR Code 失敗: IO 錯誤", e);
        }
    }

    /**
     * 生成標準尺寸的 QR Code（300x300）
     */
    public byte[] generateQRCodeImage(String data) {
        return generateQRCodeImage(data, 300, 300);
    }

    /**
     * 生成小尺寸的 QR Code（150x150）
     */
    public byte[] generateSmallQRCodeImage(String data) {
        return generateQRCodeImage(data, 150, 150);
    }

    /**
     * 生成大尺寸的 QR Code（500x500）
     */
    public byte[] generateLargeQRCodeImage(String data) {
        return generateQRCodeImage(data, 500, 500);
    }
}
