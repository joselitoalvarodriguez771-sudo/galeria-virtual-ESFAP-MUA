'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('obras', 'autor_nombre', {
      type: Sequelize.STRING(200),
      allowNull: true
    });
    await queryInterface.addConstraint('revisiones_docente', {
      fields: ['id_obra'],
      type: 'unique',
      name: 'revisiones_docente_id_obra_unique'
    });
  },

  async down(queryInterface) {
    await queryInterface.removeConstraint('revisiones_docente', 'revisiones_docente_id_obra_unique');
    await queryInterface.removeColumn('obras', 'autor_nombre');
  }
};
