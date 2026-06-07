import React, { useState, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import * as Speech from 'expo-speech';
import { StatusBar } from 'expo-status-bar';
import Constants from 'expo-constants';

const API_BASE =
  process.env.EXPO_PUBLIC_API_URL ||
  Constants.expoConfig?.extra?.apiUrl ||
  'http://192.168.1.23:3000';
const API_URL = `${API_BASE.replace(/\/$/, '')}/predict`;

function formatFlowerName(name) {
  return name.replace(/_/g, ' ').trim();
}

export default function App() {
  const [screen, setScreen] = useState('home');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState('');
  const [confidence, setConfidence] = useState(null);
  const [previewUri, setPreviewUri] = useState(null);
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const cameraRef = useRef(null);

  const predictFromBase64 = async (base64) => {
    setLoading(true);
    setResult('Analiz ediliyor...');
    setConfidence(null);

    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: base64 }),
      });

      const data = await response.json();

      if (!response.ok) {
        setResult(data.error || 'Sunucu hatası oluştu.');
        return;
      }

      if (data.cicekAdi) {
        const cicek = formatFlowerName(data.cicekAdi);
        setResult(cicek);
        setConfidence(data.oran);
        Speech.speak(cicek, { language: 'tr-TR' });
      } else {
        setResult('Çiçek tanınamadı.');
      }
    } catch (error) {
      console.error(error);
      setResult('Bağlantı hatası. Backend çalışıyor mu?');
    } finally {
      setLoading(false);
    }
  };

  const openGallery = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      setResult('Galeri izni verilmedi.');
      return;
    }

    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.6,
      base64: true,
    });

    if (picked.canceled || !picked.assets?.[0]?.base64) {
      return;
    }

    const asset = picked.assets[0];
    setPreviewUri(asset.uri);
    setScreen('home');
    await predictFromBase64(asset.base64);
  };

  const openCamera = async () => {
    if (!cameraPermission?.granted) {
      const { granted } = await requestCameraPermission();
      if (!granted) {
        setResult('Kamera izni verilmedi.');
        return;
      }
    }
    setScreen('camera');
  };

  const capturePhoto = async () => {
    if (!cameraRef.current || loading) return;

    const photo = await cameraRef.current.takePictureAsync({
      quality: 0.6,
      base64: true,
    });

    if (!photo?.base64) return;

    setPreviewUri(photo.uri);
    setScreen('home');
    await predictFromBase64(photo.base64);
  };

  if (screen === 'camera') {
    return (
      <View style={styles.cameraScreen}>
        <StatusBar style="light" />
        <CameraView style={styles.camera} ref={cameraRef}>
          <SafeAreaView style={styles.cameraOverlay}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => setScreen('home')}
              disabled={loading}
            >
              <Text style={styles.backButtonText}>← Geri</Text>
            </TouchableOpacity>

            <View style={styles.cameraHintBox}>
              <Text style={styles.cameraHint}>
                Çiçeği ortalayın, hazır olduğunuzda deklanşöre basın
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.shutterButton, loading && styles.disabled]}
              onPress={capturePhoto}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#1a5c42" />
              ) : (
                <View style={styles.shutterInner} />
              )}
            </TouchableOpacity>
          </SafeAreaView>
        </CameraView>
      </View>
    );
  }

  return (
    <LinearGradient
      colors={['#0f3d2e', '#1a6b4a', '#3d9a6f', '#8ed4a8']}
      locations={[0, 0.35, 0.7, 1]}
      style={styles.gradient}
    >
      <StatusBar style="light" />
      <View style={styles.blobTop} />
      <View style={styles.blobBottom} />

      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.emoji}>🌸</Text>
          <Text style={styles.title}>Çiçek Tanıma</Text>
          <Text style={styles.subtitle}>
            Bir fotoğraf seçin; uygulama çiçeği sizin için tanısın
          </Text>

          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={[styles.actionCard, loading && styles.disabled]}
              onPress={openCamera}
              disabled={loading}
              activeOpacity={0.85}
            >
              <Text style={styles.actionIcon}>📷</Text>
              <Text style={styles.actionTitle}>Kamera</Text>
              <Text style={styles.actionDesc}>Yeni fotoğraf çek</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionCard, loading && styles.disabled]}
              onPress={openGallery}
              disabled={loading}
              activeOpacity={0.85}
            >
              <Text style={styles.actionIcon}>🖼️</Text>
              <Text style={styles.actionTitle}>Galeri</Text>
              <Text style={styles.actionDesc}>Mevcut fotoğraf seç</Text>
            </TouchableOpacity>
          </View>

          {previewUri ? (
            <View style={styles.previewWrap}>
              <Image source={{ uri: previewUri }} style={styles.previewImage} />
            </View>
          ) : null}

          <View style={styles.resultCard}>
            {loading ? (
              <ActivityIndicator size="small" color="#1a5c42" style={styles.loader} />
            ) : null}
            <Text style={styles.resultLabel}>Sonuç</Text>
            <Text style={styles.resultText}>
              {result || 'Henüz analiz yapılmadı'}
            </Text>
            {confidence != null && !loading ? (
              <Text style={styles.confidenceText}>
                Güven: %{(confidence * 100).toFixed(0)}
              </Text>
            ) : null}
          </View>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingBottom: 32,
    alignItems: 'center',
  },
  blobTop: {
    position: 'absolute',
    top: -80,
    right: -60,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  blobBottom: {
    position: 'absolute',
    bottom: 120,
    left: -70,
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  emoji: {
    fontSize: 56,
    marginTop: 24,
    marginBottom: 8,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: 15,
    color: 'rgba(255,255,255,0.88)',
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 28,
    lineHeight: 22,
    paddingHorizontal: 12,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 14,
    width: '100%',
  },
  actionCard: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 20,
    paddingVertical: 22,
    paddingHorizontal: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 6,
  },
  actionIcon: {
    fontSize: 36,
    marginBottom: 8,
  },
  actionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1a5c42',
  },
  actionDesc: {
    fontSize: 12,
    color: '#5a7a6a',
    marginTop: 4,
    textAlign: 'center',
  },
  previewWrap: {
    marginTop: 24,
    padding: 6,
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: 20,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 4,
  },
  previewImage: {
    width: 160,
    height: 160,
    borderRadius: 16,
  },
  resultCard: {
    width: '100%',
    marginTop: 24,
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderRadius: 20,
    padding: 20,
    minHeight: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loader: {
    marginBottom: 8,
  },
  resultLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#5a7a6a',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 6,
  },
  resultText: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1a5c42',
    textAlign: 'center',
    textTransform: 'capitalize',
  },
  confidenceText: {
    marginTop: 8,
    fontSize: 14,
    color: '#3d9a6f',
    fontWeight: '600',
  },
  disabled: {
    opacity: 0.55,
  },
  cameraScreen: {
    flex: 1,
    backgroundColor: '#000',
  },
  camera: {
    flex: 1,
  },
  cameraOverlay: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 36,
  },
  backButton: {
    alignSelf: 'flex-start',
    marginTop: 8,
    backgroundColor: 'rgba(0,0,0,0.45)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 24,
  },
  backButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  cameraHintBox: {
    alignSelf: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 14,
    maxWidth: '90%',
  },
  cameraHint: {
    color: '#fff',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  shutterButton: {
    alignSelf: 'center',
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: 'rgba(255,255,255,0.35)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: '#fff',
  },
  shutterInner: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#fff',
  },
});
