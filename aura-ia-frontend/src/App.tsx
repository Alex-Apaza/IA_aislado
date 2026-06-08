import React, { useState, useRef } from 'react';
import { Camera, Image as ImageIcon, Sparkles, RefreshCw, Upload } from 'lucide-react';
import './App.css';

function App() {
  const [image, setImage] = useState<string | null>(null);
  const [prompt, setPrompt] = useState<string>('Un corte de cabello estilo pompadour moderno, degradado a los lados (mid fade)');
  const [loading, setLoading] = useState<boolean>(false);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState<boolean>(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // --- LÓGICA DE LA CÁMARA (HTML5 NATIVO) ---
  const startCamera = async () => {
    setResultImage(null);
    setImage(null);
    setCameraActive(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      alert('No se pudo acceder a la cámara. Verifica los permisos.');
      setCameraActive(false);
    }
  };

  const capturePhoto = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        const base64Data = canvas.toDataURL('image/jpeg');
        setImage(base64Data);
        stopCamera();
      }
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
    }
    setCameraActive(false);
  };

  // --- LÓGICA DE LA GALERÍA ---
  const handleGalleryUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setResultImage(null);
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // --- CONEXIÓN CON EL BACKEND ---
  const generateNewLook = async () => {
    if (!image) return alert('Por favor, tómate una foto o sube una desde tu galería.');
    
    setLoading(true);
    setResultImage(null);

    try {
      const response = await fetch('http://localhost:5000/api/generate-haircut', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: image,
          prompt: prompt
        })
      });

      const data = await response.json();
      if (data.success) {
        setResultImage(data.resultUrl);
      } else {
        alert(`Error de la IA: ${data.error}`);
      }
    } catch (error) {
      alert('Error al conectar con el servidor backend.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="simulator-container">
      <header className="simulator-header">
        <span className="badge">MÓDULO DE PRUEBA AISLADO</span>
        <h1>Simulador de Estilo con IA</h1>
        <p>Tómate una foto o sube una de tu galería para cambiar tu estilo mediante un prompt.</p>
      </header>

      <main className="simulator-grid">
        {/* PANEL IZQUIERDO: Entrada de datos */}
        <section className="panel design-card">
          <h2>1. Origen de la Imagen</h2>
          
          <div className="action-buttons">
            <button onClick={startCamera} className={`btn ${cameraActive ? 'btn-active' : ''}`}>
              <Camera size={18} /> Usar Cámara
            </button>
            <button onClick={() => fileInputRef.current?.click()} className="btn">
              <ImageIcon size={18} /> Subir de Galería
            </button>
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleGalleryUpload} 
              accept="image/*" 
              style={{ display: 'none' }} 
            />
          </div>

          {/* Visor de captura / video */}
          <div className="viewport">
            {cameraActive && (
              <div className="camera-box">
                <video ref={videoRef} autoPlay playsInline muted />
                <button onClick={capturePhoto} className="btn-capture">Capturar Rostro</button>
              </div>
            )}

            {!cameraActive && image && (
              <div className="preview-box">
                <img src={image} alt="Tu Rostro" />
                <button className="btn-reset" onClick={() => setImage(null)}>Eliminar</button>
              </div>
            )}

            {!cameraActive && !image && (
              <div className="placeholder-box">
                <Upload size={32} />
                <p>Ninguna imagen seleccionada aún</p>
              </div>
            )}
          </div>

          <h2>2. Instrucciones para la IA</h2>
          <div className="input-group">
            <label>¿Qué cambio te gustaría ver?</label>
            <textarea 
              value={prompt} 
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe el corte de cabello, color o estilo..."
            />
          </div>

          <button 
            onClick={generateNewLook} 
            disabled={loading || !image} 
            className="btn-primary"
          >
            {loading ? <><RefreshCw className="spinner" size={18} /> Procesando con IA...</> : <><Sparkles size={18} /> Generar Cambio</>}
          </button>
        </section>

        {/* PANEL DERECHO: Resultado de la IA */}
        <section className="panel result-card">
          <h2>3. Resultado de la Simulación</h2>
          <div className="viewport result-viewport">
            {loading && (
              <div className="loading-state">
                <RefreshCw className="spinner" size={48} />
                <p>La IA está analizando tu rostro y esculpiendo el nuevo diseño...</p>
              </div>
            )}
            {!loading && resultImage && (
              <div className="result-success">
                <img src={resultImage} alt="Resultado IA" />
                <a href={resultImage} target="_blank" rel="noreferrer" className="btn-download">Abrir imagen en alta resolución</a>
              </div>
            )}
            {!loading && !resultImage && (
              <div className="placeholder-box">
                <Sparkles size={32} />
                <p>Aquí aparecerá tu simulación una vez que envíes la foto</p>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;