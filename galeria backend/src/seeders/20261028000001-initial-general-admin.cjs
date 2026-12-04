'use strict';

const bcrypt = require('bcrypt');
const { QueryTypes } = require('sequelize');

module.exports = {
  async up(queryInterface) {
    const roles = await queryInterface.sequelize.query(
      'SELECT id_rol, nombre_rol FROM roles',
      { type: QueryTypes.SELECT }
    );
    const rolAdministrador = roles.find((rol) => rol.nombre_rol.toLocaleLowerCase('es').includes('admin'));
    if (!rolAdministrador) {
      throw new Error('No existe un rol de administrador. Ejecuta primero el seeder de roles.');
    }

    const administradoresGenerales = await queryInterface.sequelize.query(
      'SELECT id_usuario FROM usuarios WHERE id_rol = :idRol AND permisos IS NULL LIMIT 1',
      {
        replacements: { idRol: rolAdministrador.id_rol },
        type: QueryTypes.SELECT
      }
    );
    if (administradoresGenerales.length > 0) {
      console.log('Ya existe un administrador general; no se creó otro.');
      return;
    }

    const nombres = String(process.env.ADMIN_NOMBRES || '').trim();
    const apellidos = String(process.env.ADMIN_APELLIDOS || '').trim();
    const correoElectronico = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const password = String(process.env.ADMIN_PASSWORD || '');

    if (!nombres || !apellidos || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoElectronico)) {
      throw new Error('Define ADMIN_NOMBRES, ADMIN_APELLIDOS y un ADMIN_EMAIL válido en el entorno.');
    }
    if (password.length < 12) {
      throw new Error('ADMIN_PASSWORD debe tener al menos 12 caracteres.');
    }

    const cuentaExistente = await queryInterface.sequelize.query(
      'SELECT id_usuario, id_rol, permisos FROM usuarios WHERE correo_electronico = :correoElectronico LIMIT 1',
      {
        replacements: { correoElectronico },
        type: QueryTypes.SELECT
      }
    );
    if (cuentaExistente.length > 0) {
      const cuentaEsAdministradorGeneral =
        cuentaExistente[0].id_rol === rolAdministrador.id_rol &&
        cuentaExistente[0].permisos == null;
      if (cuentaEsAdministradorGeneral) {
        console.log(`El administrador general ${correoElectronico} ya existe; no se realizaron cambios.`);
        return;
      }
      throw new Error('El correo configurado ya pertenece a una cuenta que no es el administrador general.');
    }

    const now = new Date();
    await queryInterface.bulkInsert('usuarios', [{
      nombres,
      apellidos,
      correo_electronico: correoElectronico,
      contraseña: await bcrypt.hash(password, 10),
      id_rol: rolAdministrador.id_rol,
      id_especialidad: null,
      permisos: null,
      estado: 'Activo',
      codigo_verificacion: null,
      codigo_expiracion: null,
      createdAt: now,
      updatedAt: now
    }]);
    console.log(`Administrador general inicial creado: ${correoElectronico}`);
  },

  async down(queryInterface) {
    const correoElectronico = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    if (!correoElectronico) {
      throw new Error('Define ADMIN_EMAIL para revertir el seeder del administrador general.');
    }
    await queryInterface.bulkDelete('usuarios', {
      correo_electronico: correoElectronico,
      permisos: null
    });
  }
};
