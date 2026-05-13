import React, {useEffect, useState} from 'react';
import axios from 'axios';
const API_URL = 'http://10.0.2.2:8000';
import {MMKV} from 'react-native-mmkv';
const storage = new MMKV();
import {
  Alert,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  SafeAreaProvider,
  SafeAreaView,
} from 'react-native-safe-area-context';

import NfcManager, {Ndef, NfcTech} from 'react-native-nfc-manager';

function App() {
  const [supported, setSupported] = useState(true);
  const [isScanning, setIsScanning] = useState(false);
  const [tagText, setTagText] = useState('No tag data available');
  const [inputText, setInputText] = useState('Hello NFC');
  const [lastAction, setLastAction] = useState('Ready to scan');

  useEffect(() => {
    initNfc();

    return () => {
      NfcManager.cancelTechnologyRequest().catch(() => {});
    };
  }, []);
  async function saveTagToBackend(content: string, operation: string) {
    try {
      await axios.post(`${API_URL}/tags`, {
      content: content,
      tag_type: 'text',
      operation: operation,
      });

      console.log('Saved to backend');
    } catch (error) {
      console.log('Backend save error:', error);
    }
  }

  async function initNfc() {
    try {
      let isSupported = false;

      try {
        isSupported = await NfcManager.isSupported();
      } catch (err) {
        console.log('NFC support check failed:', err);
      }

      if (!isSupported) {
        setSupported(true);
        setLastAction('Emulator fallback mode active');
        return;
      }

      await NfcManager.start();

      setSupported(true);
      setLastAction('NFC engine is active');
    } catch (e) {
      console.log('NFC init error:', e);
      setSupported(true);
      setLastAction('Fallback mode enabled');
    }
  }

  async function readNfc() {
    try {
      setIsScanning(true);
      setLastAction('Waiting for nearby tag...');

      await NfcManager.requestTechnology(NfcTech.Ndef);

      const tag = await NfcManager.getTag();

      console.log('TAG:', tag);

      if (tag?.ndefMessage?.length) {
        const text = Ndef.text.decodePayload(tag.ndefMessage[0].payload);

        setTagText(text);
        await saveTagToBackend(text, 'read');
        setLastAction('Tag scanned successfully');
        Alert.alert('Scan Complete', text);
      } else {
        setTagText('Tag detected but empty');
        setLastAction('Empty tag detected');
      }
    } catch (e) {
      console.log('READ ERROR:', e);

      setTagText('Demo NFC Tag Data');
      setLastAction('Demo scan completed');

      Alert.alert(
        'Demo Mode',
        'NFC hardware is not available on emulator. Use a real NFC phone for actual scan.',
      );
    } finally {
      setIsScanning(false);
      NfcManager.cancelTechnologyRequest().catch(() => {});
    }
  }

  async function writeNfc() {
    if (!inputText.trim()) {
      Alert.alert('Input Required', 'Enter text before writing to tag.');
      return;
    }

    try {
      setIsScanning(true);
      setLastAction('Place writable tag near phone...');

      await NfcManager.requestTechnology(NfcTech.Ndef);

      const bytes = Ndef.encodeMessage([Ndef.textRecord(inputText)]);

      if (bytes) {
        await NfcManager.ndefHandler.writeNdefMessage(bytes);

        setTagText(inputText);
        await saveTagToBackend(inputText, 'write');
        setLastAction('Data written successfully');
        Alert.alert('Write Complete', 'Text saved to NFC tag.');
      }
    } catch (e) {
      console.log('WRITE ERROR:', e);

      setTagText(inputText);
      setLastAction('Demo write completed');

      Alert.alert(
        'Demo Mode',
        'NFC hardware is not available on emulator. Use a real NFC phone for actual write.',
      );
    } finally {
      setIsScanning(false);
      NfcManager.cancelTechnologyRequest().catch(() => {});
    }
  }

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" backgroundColor="#0B0B0B" />

      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.container}>
          <View style={styles.header}>
            <View>
              <Text style={styles.logo}>NFC0</Text>
              <Text style={styles.subtitle}>Smart Tag Control</Text>
            </View>

            <View style={styles.statusPill}>
              <View
                style={[
                  styles.statusDot,
                  {backgroundColor: supported ? '#00E676' : '#FF5252'},
                ]}
              />

              <Text style={styles.statusText}>
                {supported ? 'Ready' : 'Offline'}
              </Text>
            </View>
          </View>

          <View style={styles.heroCard}>
            <View style={styles.nfcCircleOuter}>
              <View style={styles.nfcCircleMiddle}>
                <View style={styles.nfcCircleInner}>
                  <Text style={styles.nfcIcon}>⌁</Text>
                </View>
              </View>
            </View>

            <Text style={styles.heroTitle}>
              {isScanning ? 'Listening for Signal' : 'Tap. Scan. Connect.'}
            </Text>

            <Text style={styles.heroSubtext}>
              {isScanning
                ? 'Hold your NFC tag close to the back of your phone.'
                : 'Read and write compatible NFC tags instantly.'}
            </Text>
          </View>

          <View style={styles.infoGrid}>
            <View style={styles.smallCard}>
              <Text style={styles.cardLabel}>Device Status</Text>
              <Text style={styles.cardValue}>
                {supported ? 'NFC Enabled' : 'Unavailable'}
              </Text>
            </View>

            <View style={styles.smallCard}>
              <Text style={styles.cardLabel}>Last Activity</Text>
              <Text style={styles.cardValue}>{lastAction}</Text>
            </View>
          </View>

          <View style={styles.dataCard}>
            <Text style={styles.sectionTitle}>Scanned Tag Data</Text>
            <Text style={styles.tagData}>{tagText}</Text>
          </View>

          <View style={styles.actionRow}>
            <Pressable
              style={[styles.actionButton, styles.primaryButton]}
              onPress={readNfc}>
              <Text style={styles.primaryButtonText}>Scan Tag</Text>
            </Pressable>

            <Pressable
              style={[styles.actionButton, styles.secondaryButton]}
              onPress={initNfc}>
              <Text style={styles.secondaryButtonText}>Refresh</Text>
            </Pressable>
          </View>

          <View style={styles.writeCard}>
            <Text style={styles.sectionTitle}>Write New Data</Text>

            <TextInput
              style={styles.input}
              value={inputText}
              onChangeText={setInputText}
              placeholder="Enter text to store on NFC tag"
              placeholderTextColor="#777"
            />

            <Pressable
              style={[styles.writeButton, !supported && styles.disabledButton]}
              onPress={writeNfc}
              disabled={!supported}>
              <Text style={styles.writeButtonText}>Write to Tag</Text>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0B0B0B',
  },

  container: {
    padding: 20,
    paddingBottom: 40,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },

  logo: {
    color: '#ff8b07',
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: 1,
  },

  subtitle: {
    color: '#9E9E9E',
    fontSize: 14,
    marginTop: 2,
  },

  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1A1A1A',
    borderRadius: 30,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#2B2B2B',
  },

  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 8,
    marginRight: 8,
  },

  statusText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },

  heroCard: {
    backgroundColor: '#151515',
    borderRadius: 26,
    padding: 26,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2A2A2A',
    marginBottom: 18,
  },

  nfcCircleOuter: {
    width: 160,
    height: 160,
    borderRadius: 160,
    borderWidth: 1,
    borderColor: '#3A320F',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },

  nfcCircleMiddle: {
    width: 118,
    height: 118,
    borderRadius: 118,
    borderWidth: 1,
    borderColor: '#ff8b07',
    alignItems: 'center',
    justifyContent: 'center',
  },

  nfcCircleInner: {
    width: 78,
    height: 78,
    borderRadius: 78,
    backgroundColor: '#ff8b07',
    alignItems: 'center',
    justifyContent: 'center',
  },

  nfcIcon: {
    fontSize: 46,
    color: '#0B0B0B',
    fontWeight: '900',
  },

  heroTitle: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 8,
  },

  heroSubtext: {
    color: '#AFAFAF',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 21,
  },

  infoGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 18,
  },

  smallCard: {
    flex: 1,
    backgroundColor: '#151515',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#2A2A2A',
  },

  cardLabel: {
    color: '#888',
    fontSize: 12,
    marginBottom: 8,
  },

  cardValue: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },

  dataCard: {
    backgroundColor: '#151515',
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: '#2A2A2A',
    marginBottom: 18,
  },

  sectionTitle: {
    color: '#ff8b07',
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 12,
  },

  tagData: {
    color: '#FFFFFF',
    fontSize: 16,
    lineHeight: 24,
  },

  actionRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 18,
  },

  actionButton: {
    flex: 1,
    borderRadius: 16,
    paddingVertical: 15,
    alignItems: 'center',
  },

  primaryButton: {
    backgroundColor: '#ff8b07',
  },

  secondaryButton: {
    backgroundColor: '#1A1A1A',
    borderWidth: 1,
    borderColor: '#333',
  },

  primaryButtonText: {
    color: '#0B0B0B',
    fontSize: 15,
    fontWeight: '800',
  },

  secondaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },

  writeCard: {
    backgroundColor: '#151515',
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: '#2A2A2A',
  },

  input: {
    backgroundColor: '#0F0F0F',
    color: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 16,
    padding: 14,
    fontSize: 15,
    marginBottom: 14,
  },

  writeButton: {
    backgroundColor: '#ff8b07',
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
  },

  disabledButton: {
    opacity: 0.5,
  },

  writeButtonText: {
    color: '#0B0B0B',
    fontSize: 16,
    fontWeight: '900',
  },
});

export default App;