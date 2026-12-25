import test from 'node:test';
import assert from 'node:assert/strict';
import {distanceKm,pointsFor,roundDeck} from './scoring.js';
import {locations} from './locations.js';
test('distance handles symmetry, the antimeridian and coincident points',()=>{
  assert.equal(distanceKm([2,48],[2,48]),0);
  assert.ok(Math.abs(distanceKm([179,0],[-179,0])-222.39)<0.1);
  assert.ok(Math.abs(distanceKm([0,0],[30,80])-distanceKm([30,80],[0,0]))<1e-7);
  assert.ok(Math.abs(distanceKm([0,0],[180,0])-20015)<1);
});
test('points depend on distance and stay within a round cap',()=>{
  assert.equal(pointsFor(0),5000);assert.equal(pointsFor(0.1),5000);
  assert.ok(pointsFor(100)>pointsFor(1000));assert.equal(pointsFor(20016),0);
});
test('a deck visits distinct regions first and has no duplicate photos',()=>{
  const deck=roundDeck(locations,()=>0.42);
  assert.equal(new Set(deck.map(({id})=>id)).size,locations.length);
  assert.equal(new Set(deck.slice(0,5).map(({label})=>label.split(',').at(-1).trim())).size,5);
  for(const loc of locations){assert.match(loc.image,/^https:\/\//);assert.ok(Math.abs(loc.coords[0])<=180&&Math.abs(loc.coords[1])<=90);}
});
