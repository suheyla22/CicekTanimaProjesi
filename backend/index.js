const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const tf = require('@tensorflow/tfjs');
const jpeg = require('jpeg-js');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '0.0.0.0';

app.use(cors());
app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ limit: '50mb', extended: true }));

let model;
let labels = [];

async function loadModel() {
    const modelJsonPath = path.join(__dirname, 'model.json');
    const weightsPath = path.join(__dirname, 'weights.bin');
    const metadataPath = path.join(__dirname, 'metadata.json');

    if (!fs.existsSync(weightsPath)) {
        throw new Error(
            'weights.bin bulunamadı. Teachable Machine\'den export ettiğiniz weights.bin dosyasını backend klasörüne koyun.'
        );
    }

    const modelJson = JSON.parse(fs.readFileSync(modelJsonPath, 'utf8'));
    const weightsBuffer = fs.readFileSync(weightsPath);
    const weightsArrayBuffer = weightsBuffer.buffer.slice(
        weightsBuffer.byteOffset,
        weightsBuffer.byteOffset + weightsBuffer.byteLength
    );

    model = await tf.loadLayersModel({
        load: () => ({
            modelTopology: modelJson.modelTopology ?? modelJson,
            weightSpecs: modelJson.weightsManifest[0].weights,
            weightData: new Uint8Array(weightsArrayBuffer),
        }),
    });

    const metadata = JSON.parse(fs.readFileSync(metadataPath, 'utf8'));
    labels = metadata.labels.map((label) => label.trim());

    console.log('✅ Yapay zeka modeli ve çiçek sınıfları başarıyla yüklendi!');
    console.log('Çiçek Listesi:', labels);
}

function resizeRGB(srcData, srcW, srcH, dstW, dstH) {
    const dst = new Float32Array(dstW * dstH * 3);
    const xRatio = srcW / dstW;
    const yRatio = srcH / dstH;

    for (let y = 0; y < dstH; y++) {
        for (let x = 0; x < dstW; x++) {
            const srcX = Math.floor(x * xRatio);
            const srcY = Math.floor(y * yRatio);
            const srcIdx = (srcY * srcW + srcX) * 4;
            const dstIdx = (y * dstW + x) * 3;
            dst[dstIdx] = srcData[srcIdx];
            dst[dstIdx + 1] = srcData[srcIdx + 1];
            dst[dstIdx + 2] = srcData[srcIdx + 2];
        }
    }
    return dst;
}

function imageToTensor(base64Image) {
    const imageBuffer = Buffer.from(base64Image, 'base64');
    const { data, width, height } = jpeg.decode(imageBuffer, { useTArray: true });
    const resized = resizeRGB(data, width, height, 224, 224);

    const normalized = new Float32Array(224 * 224 * 3);
    for (let i = 0; i < resized.length; i++) {
        normalized[i] = resized[i] / 127.5 - 1;
    }

    return tf.tensor4d(normalized, [1, 224, 224, 3]);
}

app.get('/health', (_req, res) => {
    res.json({
        ok: true,
        modelLoaded: Boolean(model),
        labels,
    });
});

app.post('/predict', async (req, res) => {
    try {
        const { image } = req.body;
        if (!image) {
            return res.status(400).json({ error: 'Fotoğraf verisi gönderilmedi.' });
        }
        if (!model) {
            return res.status(503).json({ error: 'Model henüz yüklenmedi.' });
        }

        const tensor = imageToTensor(image);
        const prediction = model.predict(tensor);
        const predictionsArray = await prediction.data();

        const highestProbIndex = predictionsArray.indexOf(Math.max(...predictionsArray));
        const resultFlower = labels[highestProbIndex];
        const confidence = predictionsArray[highestProbIndex];

        tensor.dispose();
        prediction.dispose();

        console.log(`📸 Tahmin: ${resultFlower} (%${(confidence * 100).toFixed(2)})`);

        res.json({
            cicekAdi: resultFlower,
            oran: confidence,
        });
    } catch (error) {
        console.error('Tahmin esnasında hata:', error);
        res.status(500).json({ error: 'Sunucu tarafında tahmin hatası oluştu.' });
    }
});

app.listen(PORT, HOST, async () => {
    console.log(`🚀 Sunucu http://localhost:${PORT} adresinde çalışıyor (ağ: http://<bilgisayar-ip>:${PORT})`);
    try {
        await loadModel();
    } catch (error) {
        console.error('❌ Model yüklenirken hata:', error.message);
        process.exit(1);
    }
});
