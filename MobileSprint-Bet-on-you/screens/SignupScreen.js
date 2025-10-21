import React, { useState, useRef } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  StyleSheet, 
  Alert, 
  ScrollView,
  Switch,
  Modal,
  Platform,
  ActivityIndicator
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CameraView, useCameraPermissions } from 'expo-camera';

export default function SignupScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');

  const [useFaceLogin, setUseFaceLogin] = useState(false);
  const [isCameraVisible, setCameraVisible] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef(null);
  const apiUrl = 'http://192.168.15.39:5000';

  const handleSignup = async () => {
    console.log("Botão de cadastro pressionado.");

    if (!email || !senha || !confirmarSenha) {
      console.log('Atenção: Por favor, preencha todos os campos.');
      Alert.alert('Atenção', 'Por favor, preencha todos os campos.');
      return;
    }
    if (senha !== confirmarSenha) {
      console.log('Erro de Validação: As senhas não coincidem.');
      Alert.alert('Erro de Validação', 'As senhas não coincidem.');
      return;
    }
    
    console.log("Validação inicial passou. A verificar se o utilizador existe...");

    try {
      const existingUser = await AsyncStorage.getItem(email);
      if (existingUser) {
        console.log('Erro: Este e-mail já está em uso.');
        Alert.alert('Erro', 'Este e-mail já está em uso.');
        return;
      }

      console.log("Utilizador não existe. A criar novo registo...");

      const user = {
        email,
        senha,
        questionarioCompleto: false,
        investimentos: [],
        lastBetDate: new Date().toISOString(),
      };
      await AsyncStorage.setItem(email, JSON.stringify(user));
      await AsyncStorage.setItem('currentUserEmail', email);

      console.log("Dados do utilizador guardados. A verificar se o login facial está ativo...");

      if (useFaceLogin) {
        console.log("Login facial está ATIVO. A pedir permissão da câmara...");
        const perm = await requestPermission();
        if (perm.granted) {
          console.log("Permissão da câmara CONCEDIDA. A abrir a câmara...");
          setCameraVisible(true);
        } else {
          console.log("Permissão da câmara NEGADA.");
          Alert.alert("Permissão Negada", "A sua conta foi criada, mas não podemos abrir a câmara sem permissão. Pode configurar o login facial mais tarde.");
          navigation.replace('Questionario', { userEmail: email });
        }
      } else {
        console.log("Login facial está INATIVO. A navegar para o questionário...");
        navigation.replace('Questionario', { userEmail: email });
      }
    } catch (error) {
      console.error("ERRO no bloco try/catch do handleSignup:", error);
      Alert.alert('Erro', 'Ocorreu um erro ao tentar criar a conta.');
    }
  };

  const handleFaceRegistration = async () => {
    if (!cameraRef.current || isRegistering) return;
    
    setIsRegistering(true);

    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.7 });
      
      const response = await fetch(photo.uri);
      const blob = await response.blob();
      
      const formData = new FormData();
      formData.append('imagem', blob, 'photo.jpg');
      formData.append('email', email);

      const apiResponse = await fetch(`${apiUrl}/cadastrar`, {
        method: 'POST',
        body: formData,
      });

      const result = await apiResponse.json();

      if (apiResponse.ok && result.sucesso) {
        console.log('Sucesso! O seu rosto foi cadastrado com sucesso.');
        Alert.alert('Sucesso!', 'O seu rosto foi cadastrado com sucesso.');
      } else {
        const errorMessage = result.erro || 'Não foi possível cadastrar o seu rosto. Pode tentar mais tarde.';
        console.log('Erro no Cadastro Facial:', errorMessage);
        Alert.alert('Erro no Cadastro Facial', errorMessage);
      }

    } catch (error) {
      console.error("Erro ao cadastrar rosto:", error);
      Alert.alert('Erro de Conexão', 'Não foi possível conectar ao servidor para cadastrar o rosto.');
    } finally {
      setIsRegistering(false);
      setCameraVisible(false);
      navigation.replace('Questionario', { userEmail: email });
    }
  };


  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Cadastro</Text>

      <TextInput style={styles.input} placeholder="Email" placeholderTextColor="#ccc" onChangeText={setEmail} value={email} keyboardType="email-address" autoCapitalize="none" />
      <TextInput style={styles.input} placeholder="Senha" placeholderTextColor="#ccc" secureTextEntry onChangeText={setSenha} value={senha} />
      <TextInput style={styles.input} placeholder="Confirmar Senha" placeholderTextColor="#ccc" secureTextEntry onChangeText={setConfirmarSenha} value={confirmarSenha} />

      <View style={styles.switchContainer}>
          <Text style={styles.switchLabel}>Ativar login por reconhecimento facial</Text>
          <Switch
            trackColor={{ false: '#767577', true: '#FFD700' }}
            thumbColor={useFaceLogin ? '#121212' : '#f4f3f4'}
            onValueChange={() => setUseFaceLogin(previousState => !previousState)}
            value={useFaceLogin}
          />
      </View>

      <TouchableOpacity style={styles.button} onPress={handleSignup}>
        <Text style={styles.buttonText}>Cadastrar</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.goBack()}>
        <Text style={styles.link}>Já tenho uma conta</Text>
      </TouchableOpacity>

      <Modal animationType="slide" transparent={true} visible={isCameraVisible} onRequestClose={() => setCameraVisible(false)}>
        <View style={styles.modalContainer}>
          <View style={styles.modalView}>
            <Text style={styles.modalTitle}>Cadastre seu Rosto</Text>
            <Text style={styles.modalSubtitle}>Posicione seu rosto de frente para a câmara e tire uma foto nítida.</Text>
            
            <View style={styles.cameraContainer}>
              <CameraView style={styles.camera} facing='front' ref={cameraRef} />
              {isRegistering && (
                <View style={styles.loadingOverlay}>
                  <ActivityIndicator size="large" color="#FFD700" />
                  <Text style={styles.loadingText}>Cadastrando...</Text>
                </View>
              )}
            </View>

            <TouchableOpacity style={[styles.button, isRegistering && styles.buttonDisabled]} onPress={handleFaceRegistration} disabled={isRegistering}>
              <Text style={styles.buttonText}>Capturar e Cadastrar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, backgroundColor: '#1F1F1F', justifyContent: 'center', padding: 20 },
  title: { color: '#FFFFFF', fontSize: 32, marginBottom: 25, textAlign: 'center', fontFamily: 'Montserrat-Bold' },
  input: { backgroundColor: '#121212', color: '#FFFFFF', padding: 15, borderRadius: 8, marginBottom: 15, fontSize: 16, fontFamily: 'Montserrat-Regular' },
  button: { backgroundColor: '#FFD700', padding: 15, borderRadius: 8, marginTop: 10 },
  buttonText: { color: '#121212', textAlign: 'center', fontFamily: 'Montserrat-Bold', fontSize: 16 },
  link: { color: '#FFD700', marginTop: 20, textAlign: 'center', fontSize: 16, fontFamily: 'Montserrat-Regular' },
  switchContainer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#121212', padding: 15, borderRadius: 8, marginVertical: 10 },
  switchLabel: { color: '#FFFFFF', fontSize: 16, fontFamily: 'Montserrat-Regular' },
  modalContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0, 0, 0, 0.8)' },
  modalView: { margin: 20, backgroundColor: '#1F1F1F', borderRadius: 20, padding: 25, alignItems: 'center', width: '90%', maxWidth: 400, borderColor: '#FFD700', borderWidth: 1 },
  modalTitle: { color: '#FFFFFF', fontSize: 20, marginBottom: 5, textAlign: 'center', fontFamily: 'Montserrat-Bold' },
  modalSubtitle: { color: '#ccc', fontSize: 14, textAlign: 'center', marginBottom: 15, fontFamily: 'Montserrat-Regular' },
  cameraContainer: { width: 250, height: 250, borderRadius: 125, overflow: 'hidden', backgroundColor: '#121212', borderColor: '#FFD700', borderWidth: 2, marginBottom: 15, justifyContent: 'center', alignItems: 'center' },
  camera: { flex: 1, width: '100%', height: '100%' },
  loadingOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0, 0, 0, 0.6)', justifyContent: 'center', alignItems: 'center' },
  loadingText: { color: '#FFFFFF', marginTop: 10, fontFamily: 'Montserrat-Regular', fontSize: 16 },
  buttonDisabled: { backgroundColor: '#555' },
});