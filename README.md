# Sprint 4 - IoT & IoB

## 🧠 Sobre o Projeto

Este projeto demonstra a **integração de uma API de reconhecimento facial** (o "cérebro") com uma **aplicação móvel** (o "corpo"), num contexto prático de **Internet of Things (IoT)** e **Internet of Bodies (IoB)**.

O objetivo principal é apresentar a **arquitetura de um sistema** em que dados biométricos (rosto) são capturados por um dispositivo, enviados para um servidor para **processamento de Inteligência Artificial**, e utilizados para **autenticar um utilizador** de forma segura e eficiente.

A aplicação móvel, **“Bet on You”**, serve como **prova de conceito** para esta integração.

---

## 👥 Integrantes do Grupo — Turma 3ESPY (2025)

| Nome                    | RM     |
|--------------------------|--------|
| Fabrício Saavedra        | 97631  |
| Guilherme Akio           | 98582  |
| Guilherme Morais         | 551981 |
| Açussena Macedo Mautone  | 552568 |

---

## ⚙️ Como Rodar o Projeto

O sistema é composto por **duas partes** que devem ser executadas em **terminais separados** e se completam ao uso:

- **Backend (API)** – Responsável pela lógica de reconhecimento 
- **Frontend (Aplicativo)** – Responsável pela interface e comunicação com o usuário

---

### 🧩 1. Backend (Pasta: `API_python`)

API responsável pelo reconhecimento facial e comunicação com o app.

#### Instruções de Execução

É necessario ter python instalado no computador

```bash
# Navegue até a pasta da API
cd API_python/

# Instale as dependências necessárias
pip install flask flask-cors numpy Pillow opencv-contrib-python

# Inicie o servidor
python Facial_API.py
```

> 🔎 **Importante:**  
> Anote o seu endereço IP local exibido no terminal (ex: `http://192.168.0.10:5000`). 
> Caso necessario alterar o IP no arquivo MobileSprint-Bet-on-you > screens > LoginScreen linha 80/SignupScreen linha 28> alterar a variavel apiUrl
> Mantenha este terminal em execução.

---

### 📱 2. Frontend (Pasta: `Bet_On_You`)

Aplicativo móvel desenvolvido com **React Native** e **Expo**, que consome os endpoints da API.
´

É necessario ter node.js instalado no computador

#### Instruções de Execução

```bash
# Abra um novo terminal e acesse a pasta do app
cd MobileSprint-Bet-on-you/

# Instale as dependências
npm install

# Configure o IP da API
# Abra os ficheiros:
#   screens/LoginScreen.js
#   screens/SignupScreen.js
# Substitua a linha:
#   const apiUrl = '...';
# Pelo IP do servidor da API anotado anteriormente.

# Inicie o aplicativo
npx expo start

# Para iniciar em Web aperte W
# Para iniciar em Android aperte A
# caso necessario siga as instruções do terminal
```

> 📲 **Recomendado:**  
> Rode o arquivo usando android studio.  
> O programa rodando em web, pode ocorrer erros inesperados, mas deve funcionar normalmente a funcionalidade.
> Certifique-se de que **computador e telemóvel estejam na mesma rede Wi-Fi**.

---

## 🧾 Versão do Projeto

Esta versão foi desenvolvida para **apresentação e avaliação da disciplina de IoT & IoB**.  
As funcionalidades do aplicativo móvel são **secundárias**, servindo como **demonstração prática da integração** e funcionamento da **API de reconhecimento facial**.

---

## 🎥 Vídeo de Demonstração

O video se encontra dentro desta pasta IOT & IOB.mp4

---

## 📚 Tecnologias Utilizadas

- **Python** (Flask, OpenCV, NumPy, Pillow)
- **JavaScript / React Native (Expo)**
- **Flask-Cors** (para comunicação entre API e app)
- **Inteligência Artificial aplicada a biometria facial**

---

## 🧩 Estrutura do Projeto

```
├── API_python/
│   ├── api_completa.py
│   ├── face_model.yml
│   ├── labels.npy
│   └── ...
│
└── Bet_On_You/
    ├── screens/
    │   ├── LoginScreen.js
    │   ├── SignupScreen.js
    │   └── ...
    ├── App.js
    └── package.json
```

---


## 💡 Observações

- Certifique-se de ter o **Python 3.8+** e o **Node.js 18+** instalados.  
- Caso o reconhecimento facial não funcione corretamente, verifique:
  - Permissões de câmera no dispositivo;
  - Caminho correto dos arquivos `face_model.yml` e `labels.npy`;
  - IP da API configurado no aplicativo.
- Video de demonstração https://youtu.be/vB3eE-NPX34
