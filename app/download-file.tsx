import { View, Text, StyleSheet, Pressable, Platform } from 'react-native';
import { Download } from 'lucide-react-native';

export default function DownloadFilePage() {
  const handleDownload = async () => {
    if (Platform.OS === 'web') {
      try {
        const response = await fetch('/download');
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'goalietrax-app.zip';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
      } catch (error) {
        alert('Download failed. The file is located at: /tmp/cc-agent/60053102/project/goalietrax-app.zip');
      }
    } else {
      alert('Downloads are only available on web platform');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Download size={64} color="#2563eb" style={styles.icon} />
        <Text style={styles.title}>Download GoalieTrax App</Text>
        <Text style={styles.subtitle}>goalietrax-app.zip</Text>

        <Pressable style={styles.button} onPress={handleDownload}>
          <Download size={20} color="#fff" />
          <Text style={styles.buttonText}>Download File</Text>
        </Pressable>

        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>File Location:</Text>
          <Text style={styles.infoText}>/tmp/cc-agent/60053102/project/goalietrax-app.zip</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    padding: 20,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 32,
    alignItems: 'center',
    maxWidth: 500,
    width: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  icon: {
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#6b7280',
    marginBottom: 32,
  },
  button: {
    backgroundColor: '#2563eb',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  infoCard: {
    marginTop: 32,
    padding: 16,
    backgroundColor: '#f9fafb',
    borderRadius: 8,
    width: '100%',
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 12,
    color: '#6b7280',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
});
