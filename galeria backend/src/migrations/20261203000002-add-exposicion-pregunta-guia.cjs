'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('exposiciones', 'pregunta_guia', {
      type: Sequelize.STRING(300),
      allowNull: true
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('exposiciones', 'pregunta_guia');
  }
};
