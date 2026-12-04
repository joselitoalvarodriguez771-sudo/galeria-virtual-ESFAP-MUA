'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('obras', {
      id_obra: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      id_estudiante: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'usuarios', key: 'id_usuario' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      id_especialidad: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: 'especialidades', key: 'id_especialidad' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL'
      },
      tipo_obra: {
        type: Sequelize.ENUM('Estudiantil', 'Institucional'),
        allowNull: false,
        defaultValue: 'Estudiantil'
      },
      título: { 
        type: Sequelize.STRING(150), 
        allowNull: false 
      },
      descripción: { 
        type: Sequelize.TEXT 
      },
      técnica: { 
        type: Sequelize.STRING(100) 
      },
      dimensiones: { 
        type: Sequelize.STRING(50) 
      },
      anio_creacion: { 
        type: Sequelize.INTEGER 
      },
      imagen_url: { 
        type: Sequelize.STRING(255), 
        allowNull: true
      },
      media_url: {
        type: Sequelize.STRING(255),
        allowNull: true
      },
      media_tipo: {
        type: Sequelize.ENUM('imagen', 'audio', 'video'),
        allowNull: false,
        defaultValue: 'imagen'
      },
      detalles_especialidad: {
        type: Sequelize.JSON,
        allowNull: true
      },
      estado_publicacion: {
        type: Sequelize.ENUM('Pendiente', 'Publicado', 'Rechazado'),
        defaultValue: 'Pendiente'
      },
      fecha_subida: { 
        type: Sequelize.DATE, 
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') 
      },
      createdAt: { 
        allowNull: false, 
        type: Sequelize.DATE, 
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') 
      },
      updatedAt: { 
        allowNull: false, 
        type: Sequelize.DATE, 
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') 
      }
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('obras');
  }
};