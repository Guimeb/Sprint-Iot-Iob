import React, { useState, useRef } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  StyleSheet, 
  Alert, 
  Image, 
  ScrollView,
  Modal,
  Platform,
  ActivityIndicator
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { CameraView, useCameraPermissions } from 'expo-camera';

export default function LoginScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  
  const [isCameraVisible, setCameraVisible] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef(null);

  const [isVerifying, setIsVerifying] = useState(false);

  const handleLogin = async () => {
    if (!email || !senha) {
      Alert.alert('Erro', 'Por favor, preencha todos os campos.');
      return;
    }
    try {
      const userData = await AsyncStorage.getItem(email);
      if (userData) {
        const user = JSON.parse(userData);
        if (user.senha === senha) {
          await AsyncStorage.setItem('currentUserEmail', email);
          if (user.questionarioCompleto) {
            navigation.replace('Main');
          } else {
            navigation.replace('Questionario', { userEmail: email });
          }
        } else {
          Alert.alert('Erro', 'Senha incorreta!');
        }
      } else {
        Alert.alert('Erro', 'Usuário não encontrado!');
      }
    } catch (error) {
      Alert.alert('Erro', 'Ocorreu um erro ao tentar fazer login.');
    }
  };

  const openCamera = async () => {
    if (!permission) return;
    let perm = permission;
    if (!permission.granted) {
      perm = await requestPermission();
    }
    
    if (perm.granted) {
      setCameraVisible(true);
    } else {
      Alert.alert('Permissão Negada', 'Você precisa permitir o uso da câmera para o login facial.');
    }
  };

  const handlePictureTaken = async () => {
    if (!cameraRef.current || isVerifying) return;
    
    setIsVerifying(true);

    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.7,
      });

      const apiUrl = 'http://192.168.15.39:5000/reconhecer';
      const uri = photo.uri;
      
      const response = await fetch(uri);
      const blob = await response.blob();
      
      const formData = new FormData();
      formData.append('imagem', blob, 'photo.jpg');

      const apiResponse = await fetch(apiUrl, {
        method: 'POST',
        body: formData,
      });

      const result = await apiResponse.json();

      console.log("Resposta recebida da API:", JSON.stringify(result, null, 2));

      if (apiResponse.ok && result.resultados && result.resultados.length > 0) {
        const person = result.resultados[0];
        if (person.nome && person.nome !== "Desconhecido") {
          Alert.alert('Sucesso!', `Bem-vindo(a), ${person.nome}!`);
          setCameraVisible(false);
          navigation.replace('Main');
        } else {
          Alert.alert('Falha na Verificação', 'Rosto não reconhecido. Tente novamente.');
        }
      } else {
        const errorMessage = result.erro || result.mensagem || 'Não foi possível verificar o rosto.';
        Alert.alert('Erro', errorMessage);
      }

    } catch (error) {
      console.error('Erro ao conectar com a API:', error);
      Alert.alert('Erro de Conexão', 'Não foi possível conectar ao servidor.');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Image source={require('../assets/logo-variant2.png')} style={styles.logo} />
      <Text style={styles.title}>Login</Text>
      <TextInput style={styles.input} placeholder="Email" placeholderTextColor="#ccc" onChangeText={setEmail} value={email} keyboardType="email-address" autoCapitalize="none"/>
      <TextInput style={styles.input} placeholder="Senha" placeholderTextColor="#ccc" secureTextEntry onChangeText={setSenha} value={senha}/>
      
      <TouchableOpacity style={styles.button} onPress={handleLogin}>
        <Text style={styles.buttonText}>Entrar</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.faceButton} onPress={openCamera}>
        <Text style={styles.faceButtonText}>Login com Rosto</Text>
      </TouchableOpacity>
      
      <TouchableOpacity onPress={() => navigation.navigate('Cadastro')}>
        <Text style={styles.link}>Criar conta</Text>
      </TouchableOpacity>

      <Modal animationType="slide" transparent={true} visible={isCameraVisible} onRequestClose={() => !isVerifying && setCameraVisible(false)}>
        <View style={styles.modalContainer}>
          <View style={styles.modalView}>
            <Text style={styles.modalTitle}>Posicione seu rosto</Text>
            
            <View style={styles.cameraContainer}>
              <CameraView style={styles.camera} facing='front' ref={cameraRef} />
              
              {isVerifying && (
                <View style={styles.loadingOverlay}>
                  <ActivityIndicator size="large" color="#FFD700" />
                  <Text style={styles.loadingText}>Verificando...</Text>
                </View>
              )}
            </View>

            <TouchableOpacity style={[styles.button, isVerifying && styles.buttonDisabled]} onPress={handlePictureTaken} disabled={isVerifying}>
              <Text style={styles.buttonText}>Verificar Rosto</Text>
            </TouchableOpacity>

            <TouchableOpacity disabled={isVerifying} onPress={() => setCameraVisible(false)}>
              <Text style={[styles.link, isVerifying && styles.linkDisabled]}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, backgroundColor: '#1F1F1F', justifyContent: 'center', padding: 20 },
  logo: { width: 150, height: 150, resizeMode: 'contain', alignSelf: 'center', marginBottom: 30, },
  title: { color: '#FFFFFF', fontSize: 32, marginBottom: 25, textAlign: 'center', fontFamily: 'Montserrat-Bold' },
  input: { backgroundColor: '#121212', color: '#FFFFFF', padding: 15, borderRadius: 8, marginBottom: 15, fontSize: 16, fontFamily: 'Montserrat-Regular' },
  button: { backgroundColor: '#FFD700', padding: 15, borderRadius: 8, marginTop: 10 },
  buttonText: { color: '#121212', textAlign: 'center', fontFamily: 'Montserrat-Bold', fontSize: 16 },
  link: { color: '#FFD700', marginTop: 20, textAlign: 'center', fontSize: 16, fontFamily: 'Montserrat-Regular' },
  faceButton: { backgroundColor: 'transparent', padding: 10, borderRadius: 8, marginTop: 15, borderWidth: 1, borderColor: '#FFD700', },
  faceButtonText: { color: '#FFD700', textAlign: 'center', fontFamily: 'Montserrat-Bold', fontSize: 16, },
  modalContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0, 0, 0, 0.8)', },
  modalView: { margin: 20, backgroundColor: '#1F1F1F', borderRadius: 20, padding: 25, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 4, elevation: 5, width: '90%', maxWidth: 400, borderColor: '#FFD700', borderWidth: 1, },
  modalTitle: { color: '#FFFFFF', fontSize: 20, marginBottom: 15, textAlign: 'center', fontFamily: 'Montserrat-Bold', },
  cameraContainer: { width: 250, height: 250, borderRadius: 125, overflow: 'hidden', backgroundColor: '#121212', borderColor: '#FFD700', borderWidth: 2, marginBottom: 15, justifyContent: 'center', alignItems: 'center' },
  camera: { flex: 1, width: '100%', height: '100%' },
  loadingOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0, 0, 0, 0.6)', justifyContent: 'center', alignItems: 'center', },
  loadingText: { color: '#FFFFFF', marginTop: 10, fontFamily: 'Montserrat-Regular', fontSize: 16, },
  buttonDisabled: { backgroundColor: '#555', },
  linkDisabled: { color: '#555', },
});