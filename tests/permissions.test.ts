import { test } from 'node:test';
import assert from 'node:assert/strict';
import { can } from '../src/lib/permissions';
test('Reportes exclusivos del gerente',()=>{assert.equal(can('GERENTE','reports'),true);for(const role of ['ADMIN','COMPRAS','OPERADOR','POSTVENTA'] as const)assert.equal(can(role,'reports'),false);});
test('Costos restringidos',()=>{assert.equal(can('OPERADOR','costs'),false);assert.equal(can('POSTVENTA','costs'),false);assert.equal(can('COMPRAS','costs'),true);});
test('Administración exclusiva',()=>{assert.equal(can('ADMIN','admin'),true);assert.equal(can('GERENTE','admin'),false);});
