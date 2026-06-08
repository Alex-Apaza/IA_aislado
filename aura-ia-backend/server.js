// server.js (Actualizado para FLUX.2 Pro)
import express from 'express';
import Replicate from 'replicate';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
app.use(cors());
// Aumentamos el límite porque las fotos de las cámaras o galerías en Base64 pueden ser pesadas
app.use(express.json({ limit: '15mb' })); 

// Inicializa Replicate (automáticamente buscará el REPLICATE_API_TOKEN en tu archivo .env)
const replicate = new Replicate();

app.post('/api/generate-haircut', async (req, res) => {
  try {
    const { imageBase64, prompt } = req.body;

    if (!imageBase64) {
      return res.status(400).json({ error: 'No se recibió la imagen del rostro.' });
    }

    console.log('Solicitud recibida. Conectando con FLUX.2 Pro...');

    // Aquí estructuramos el input combinando tu imagen base con el prompt del corte
    const input = {
      // Usamos la imagen que viene del frontend (React) como referencia
      image: imageBase64, 
      // Estructuramos el prompt en inglés para que FLUX lo entienda a la perfección
      prompt: `A professional studio portrait photography of the exact same person from the reference image, but modifying their hair to a ${prompt}. The facial structure, facial features, eyes, skin tone, and expression must remain completely identical and unaltered. Realistic texture, 4k resolution.`,
      aspect_ratio: "1:1",
      output_format: "webp",
      output_quality: 90,
      // Este parámetro (si el modelo lo soporta en su interfaz) ayuda a que respete más la foto original
      image_strength: 0.90 
    };

    // Ejecutamos el modelo tal cual como venía en tu ejemplo
    const output = await replicate.run("black-forest-labs/flux-2-pro", { input });

    // Siguiendo tu documentación de Replicate, extraemos la URL de la imagen generada
    // Nota: Si output es un objeto con el método .url(), lo llamamos; si es directo una URL o ReadableStream, lo manejamos.
    let finalImageUrl = "";
    if (output && typeof output.url === 'function') {
      finalImageUrl = output.url();
    } else if (typeof output === 'string') {
      finalImageUrl = output;
    } else if (output && output.constructor && output.constructor.name === 'ReadableStream') {
      // Por si devuelve el archivo binario directo, Replicate en su SDK suele resolverlo a URL string si se usa await de forma simple
      finalImageUrl = output.toString();
    }

    console.log('¡Imagen generada con éxito por FLUX.2 Pro!', finalImageUrl);
    
    // Le respondemos a tu interfaz de React
    res.json({ 
      success: true, 
      resultUrl: finalImageUrl 
    });

  } catch (error) {
    console.error('Error en el proceso de IA:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

const PORT = 5000;
app.listen(PORT, () => {
  console.log(`Servidor de IA corriendo en http://localhost:${PORT}`);
});