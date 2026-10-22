'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const columnas = await queryInterface.describeTable('obras');
    if (!columnas.media_url) {
      await queryInterface.addColumn('obras', 'media_url', {
        type: Sequelize.STRING(255),
        allowNull: true
      });
    }
    if (!columnas.media_tipo) {
      await queryInterface.addColumn('obras', 'media_tipo', {
        type: Sequelize.ENUM('imagen', 'audio', 'video'),
        allowNull: false,
        defaultValue: 'imagen'
      });
    }
    if (!columnas.detalles_especialidad) {
      await queryInterface.addColumn('obras', 'detalles_especialidad', {
        type: Sequelize.JSON,
        allowNull: true
      });
    }
  },

  async down(queryInterface) {
    const columnas = await queryInterface.describeTable('obras');
    if (columnas.detalles_especialidad) await queryInterface.removeColumn('obras', 'detalles_especialidad');
    if (columnas.media_tipo) await queryInterface.removeColumn('obras', 'media_tipo');
    if (columnas.media_url) await queryInterface.removeColumn('obras', 'media_url');
  }
};
