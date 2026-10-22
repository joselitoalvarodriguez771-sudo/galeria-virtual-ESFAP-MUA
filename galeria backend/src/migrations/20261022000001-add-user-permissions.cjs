'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const columnas = await queryInterface.describeTable('usuarios');
    if (!columnas.permisos) {
      await queryInterface.addColumn('usuarios', 'permisos', {
        type: Sequelize.JSON,
        allowNull: true,
        defaultValue: null
      });
    }
  },

  async down(queryInterface) {
    const columnas = await queryInterface.describeTable('usuarios');
    if (columnas.permisos) await queryInterface.removeColumn('usuarios', 'permisos');
  }
};
