import cv2
import numpy as np
import os
import sys
from flask import Flask, request, jsonify
from flask_cors import CORS
import io
from PIL import Image
import threading

# ---------- CONFIGURAÇÃO GERAL ----------
DATA_PATH = "dataset"           # Pasta onde as imagens de treino serão guardadas
MODEL_PATH = "face_model.yml"   # Ficheiro do modelo treinado
LABELS_PATH = "labels.npy"      # Ficheiro de mapeamento de labels (nomes)
THRESHOLD = 85                  # Limite de confiança para reconhecimento
IMG_SIZE = (200, 200)           # Tamanho padrão para as imagens de rosto
# ----------------------------------------

# --- Variáveis Globais para o Modelo e Classificadores ---
model_lock = threading.Lock()
face_recognizer = cv2.face.LBPHFaceRecognizer_create()
label_dict = {}
face_cascade_front = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
face_cascade_profile = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_profileface.xml")

# --- FUNÇÃO PARA (RE)CARREGAR O MODELO ---
def carregar_modelo():
    """Carrega o modelo e as labels dos ficheiros. É seguro chamar esta função várias vezes."""
    global label_dict
    with model_lock:
        if os.path.exists(MODEL_PATH) and os.path.exists(LABELS_PATH):
            face_recognizer.read(MODEL_PATH)
            loaded_labels = np.load(LABELS_PATH, allow_pickle=True).item()
            # Garante que as chaves são inteiros
            label_dict = {int(k): v for k, v in loaded_labels.items()}
            print("Modelo e labels carregados com sucesso.")
            return True
        else:
            print("Aviso: Ficheiro de modelo ou labels não encontrado. O reconhecimento não funcionará até que um rosto seja cadastrado e treinado.")
            return False

# --- FUNÇÃO DE TREINO ---
def treinar_modelo():
    """Lê todas as imagens da pasta 'dataset', treina o modelo e guarda os ficheiros."""
    print("\nIniciando processo de treino do modelo...")
    
    people = [p for p in os.listdir(DATA_PATH) if os.path.isdir(os.path.join(DATA_PATH, p))]
    
    faces_data = []
    labels = []
    new_label_dict = {}
    label_id = 0

    for person_name in people:
        person_path = os.path.join(DATA_PATH, person_name)
        image_files = [f for f in os.listdir(person_path) if f.lower().endswith(('.png', '.jpg', '.jpeg'))]

        if not image_files:
            continue

        new_label_dict[label_id] = person_name
        print(f"Processando {len(image_files)} imagens de '{person_name}' (Label ID: {label_id})")

        for file_name in image_files:
            img_path = os.path.join(person_path, file_name)
            img = cv2.imread(img_path, cv2.IMREAD_GRAYSCALE)
            if img is None:
                continue
            
            img_resized = cv2.resize(img, IMG_SIZE, interpolation=cv2.INTER_LANCZOS4)
            img_equalized = cv2.equalizeHist(img_resized)
            
            faces_data.append(img_equalized)
            labels.append(label_id)
        
        label_id += 1

    if not faces_data:
        print("Nenhuma imagem encontrada para treino. O modelo não foi atualizado.")
        return

    print("\nTreinando o reconhecedor com as novas imagens...")
    with model_lock:
        recognizer = cv2.face.LBPHFaceRecognizer_create()
        recognizer.train(np.array(faces_data), np.array(labels))
        
        recognizer.save(MODEL_PATH)
        np.save(LABELS_PATH, new_label_dict)
    
    print("Treino concluído. Recarregando o modelo na memória...")
    carregar_modelo()

app = Flask(__name__)
CORS(app)

# --- ENDPOINT DE CADASTRO ---
@app.route('/cadastrar', methods=['POST'])
def cadastrar_rosto():
    """Recebe uma imagem e um e-mail, guarda a imagem e retreina o modelo."""
    if 'imagem' not in request.files or 'email' not in request.form:
        return jsonify({'erro': "É necessário enviar uma 'imagem' e um 'email'."}), 400

    file = request.files['imagem']
    email = request.form['email']

    if file.filename == '' or email == '':
        return jsonify({'erro': 'Ficheiro ou e-mail enviado sem conteúdo.'}), 400

    try:
        # Cria a pasta para a pessoa (usando o e-mail como nome da pasta)
        person_path = os.path.join(DATA_PATH, email)
        os.makedirs(person_path, exist_ok=True)

        # Converte a imagem recebida para o formato OpenCV
        file_stream = file.read()
        pil_image = Image.open(io.BytesIO(file_stream)).convert('L') # Converte para grayscale
        cv_image = np.array(pil_image)
        
        # Detecta o rosto na imagem para garantir a qualidade
        faces = face_cascade_front.detectMultiScale(cv_image, scaleFactor=1.1, minNeighbors=5, minSize=(80, 80))
        if len(faces) == 0:
            return jsonify({'erro': 'Nenhum rosto detetado na imagem de cadastro. Tente uma foto mais nítida e de frente.'}), 400
        
        # Pega no maior rosto
        (x, y, w, h) = sorted(faces, key=lambda r: r[2]*r[3], reverse=True)[0]
        face_roi = cv_image[y:y+h, x:x+w]
        face_resized = cv2.resize(face_roi, IMG_SIZE, interpolation=cv2.INTER_LANCZOS4)
        
        # --- SALVAR IMAGEM ORIGINAL E VARIAÇÕES ---
        # Salva a imagem original
        cv2.imwrite(os.path.join(person_path, "original.jpg"), face_resized)

        # Cria e salva 4 variações para fortalecer o treino
        # Rotação
        for angle in [-8, 8]:
            M = cv2.getRotationMatrix2D((IMG_SIZE[0]/2, IMG_SIZE[1]/2), angle, 1)
            rotated = cv2.warpAffine(face_resized, M, IMG_SIZE)
            cv2.imwrite(os.path.join(person_path, f"rot_{angle}.jpg"), rotated)
        # Brilho
        for alpha in [0.8, 1.2]:
            bright = np.clip(face_resized.astype(np.float32) * alpha, 0, 255).astype(np.uint8)
            cv2.imwrite(os.path.join(person_path, f"bright_{int(alpha*100)}.jpg"), bright)

        print(f"Rosto para '{email}' salvo com sucesso. A iniciar retreino do modelo.")
        
        # Chama a função de treino para atualizar o modelo com a nova pessoa
        treinar_modelo()
        
        return jsonify({'sucesso': True, 'mensagem': f'Rosto para {email} cadastrado com sucesso.'})

    except Exception as e:
        print(f"ERRO INTERNO no cadastro: {e}")
        return jsonify({'erro': 'Falha ao processar a imagem de cadastro.'}), 500


# --- ENDPOINT DE RECONHECIMENTO ---
@app.route('/reconhecer', methods=['POST'])
def reconhecer_rosto():
    if 'imagem' not in request.files:
        return jsonify({'erro': "Chave 'imagem' não encontrada."}), 400
    
    file = request.files['imagem']
    if file.filename == '':
        return jsonify({'erro': 'Ficheiro enviado sem nome.'}), 400

    try:
        file_stream = file.read()
        pil_image = Image.open(io.BytesIO(file_stream)).convert('RGB')
        cv_image = np.array(pil_image)
        cv_image = cv_image[:, :, ::-1].copy()
        gray = cv2.cvtColor(cv_image, cv2.COLOR_BGR2GRAY)
        
        faces = face_cascade_front.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=5, minSize=(80, 80))
        if len(faces) == 0:
            faces = face_cascade_profile.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=5, minSize=(80, 80))

        if len(faces) == 0:
            return jsonify({'resultados': [], 'mensagem': 'Nenhum rosto detetado na imagem.'})

        (x, y, w, h) = sorted(faces, key=lambda r: r[2]*r[3], reverse=True)[0]

        face_roi = gray[y:y+h, x:x+w]
        face_resized = cv2.resize(face_roi, IMG_SIZE, interpolation=cv2.INTER_LANCZOS4)
        face_equalized = cv2.equalizeHist(face_resized)
        
        with model_lock:
            # Verifica se o modelo está carregado antes de usar
            if not label_dict:
                return jsonify({'erro': 'O modelo de reconhecimento ainda não foi treinado.'}), 503
            
            label_id, confidence = face_recognizer.predict(face_equalized)
        
        if confidence < THRESHOLD:
            # O nome da pessoa é o e-mail, que está guardado no dicionário de labels
            name = label_dict.get(label_id, "ID Desconhecido")
        else:
            name = "Desconhecido"
        
        resultados = [{
            'nome': name,
            'confianca': round(confidence, 2),
            'box': [int(x), int(y), int(w), int(h)]
        }]

        return jsonify({'resultados': resultados})

    except Exception as e:
        print(f"ERRO INTERNO no reconhecimento: {e}")
        return jsonify({'erro': 'Falha ao processar a imagem.'}), 500


# --- Executa o servidor ---
if __name__ == '__main__':
    os.makedirs(DATA_PATH, exist_ok=True) # Garante que a pasta 'dataset' existe
    carregar_modelo() # Tenta carregar um modelo existente ao iniciar
    print("A iniciar servidor Flask...")
    app.run(host='0.0.0.0', port=5000)