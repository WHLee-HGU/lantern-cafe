import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../docs/vendor/three.module.min.js';
import {paper} from '../docs/paper.js';

function compile(material){
 const {vertexShader,fragmentShader}=T.ShaderLib.lambert;
 const shader={uniforms:{},vertexShader,fragmentShader};
 material.onBeforeCompile(shader);
 return shader;
}

test('pastel materials share filtered paper stock while preserving their paint',()=>{
 const map=new T.Texture();
 const floor=paper({map,side:T.DoubleSide,vertexColors:true,lift:.045,depth:1.13});
 assert.ok(floor.isMeshLambertMaterial);
 assert.equal(floor.envMap,null);
 assert.equal(floor.map,map);
 assert.equal(floor.side,T.DoubleSide);
 assert.equal(floor.vertexColors,true);
 const {uniforms}=compile(floor);
 assert.equal(uniforms.uPaperLift.value,.045);
 assert.equal(uniforms.uPaperDepth.value,1.13);
 const stock=uniforms.uPaperStock.value;
 assert.equal(stock,compile(paper()).uniforms.uPaperStock.value);
 assert.ok(stock.isDataTexture);
 assert.equal(stock.colorSpace,T.NoColorSpace);
 assert.equal(stock.wrapS,T.RepeatWrapping);
 assert.equal(stock.wrapT,T.RepeatWrapping);
 assert.ok(stock.generateMipmaps);
 assert.equal(stock.minFilter,T.LinearMipmapLinearFilter);
});

test('paper grain follows the mesh and its instances, keeping Three lighting and fog',()=>{
 const {vertexShader,fragmentShader}=compile(paper());
 assert.match(vertexShader,/paperMetres = position/);
 assert.match(vertexShader,/instanceMatrix/);
 assert.match(vertexShader,/#include <skinning_vertex>/);
 assert.match(fragmentShader,/#include <color_fragment>[\s\S]+texture2D\(uPaperStock/);
 assert.match(fragmentShader,/outgoingLight \+= bright[\s\S]+#include <opaque_fragment>/);
 assert.match(fragmentShader,/#include <fog_fragment>/);
 assert.doesNotMatch(fragmentShader,/gl_FragCoord|cameraPosition/);
});
