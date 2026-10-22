import multer from 'multer';

const storage = multer.memoryStorage();
export const upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    const tipoPermitido = file.fieldname === 'portada'
      ? file.mimetype.startsWith('image/')
      : file.mimetype.startsWith('image/') ||
        file.mimetype.startsWith('audio/') ||
        file.mimetype.startsWith('video/');
    if (!tipoPermitido) {
      return callback(new Error(file.fieldname === 'portada'
        ? 'La portada debe ser una imagen.'
        : 'El archivo debe ser una imagen, audio o video.'));
    }
    callback(null, true);
  }
});