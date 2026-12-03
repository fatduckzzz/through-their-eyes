// Copies the story's scene pictures and English text into the free-roaming game, so both use the same art.
var fs=require('fs'),vm=require('vm'),path=require('path');
var site=process.argv[2],out=process.argv[3];
var html=fs.readFileSync(path.join(site,'index.html'),'utf8').replace(/\r/g,'');
var c={};vm.createContext(c);vm.runInContext(fs.readFileSync(path.join(site,'i18n.js'),'utf8')+';this.I=I18N',c);
var en=c.I.en||c.I;
var text={};Object.keys(en).filter(k=>/^(t\.(deutan|protan|tritan|achro)\.|brief\.|w\.|b\.|c\.|f\.|e\.|m\.|g\.|t\.|fb\.)/.test(k)).forEach(k=>text[k]=en[k]);
function between(s,a,b){var i=s.indexOf(a);if(i<0)throw new Error('missing '+a);var j=s.indexOf(b,i);if(j<0)throw new Error('missing end '+b);return s.slice(i,j);}
var art={};['w','b','c','f','e','m','g','t'].forEach(function(id){
  var sec=between(html,'<section class="screen scene" id="'+id+'"','</section>');
  var world=between(sec,'<div class="world simfx">','<div class="panel">');
  world=world.slice('<div class="world simfx">'.length).trim().replace(/<\/div>\s*$/,'').trim();
  // translate the labels drawn inside the pictures
  world=world.replace(/(<text[^>]*data-i-svg="([^"]+)"[^>]*>)([^<]*)(<\/text>)/g,function(m,a,k,old,z){return a+(en[k]||old)+z;});
  world=world.replace(/<(\w+)([^>]*) data-i="([^"]+)"([^>]*)><\/\1>/g,function(m,tag,a,k,b){return '<'+tag+a+b+'>'+(en[k]||'')+'</'+tag+'>';});
  art[id]=world;
});
var sym=between(html,'<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>','</defs></svg>');
var filters=(sym.match(/<filter id="f-[a-z]+"[\s\S]*?<\/filter>/g)||[]).join('');
var sunset=between(sym,'<symbol id="art-sunset"','</symbol>').replace(/<symbol[^>]*>/,'');
fs.writeFileSync(out,'/* made from the story site by build_art.js - do not edit by hand */\nwindow.FREE_ART = '+JSON.stringify({scenes:art,text:text,filters:filters,sunset:sunset})+';\n');
console.log('scenes',Object.keys(art).length,'text keys',Object.keys(text).length,'filters',(filters.match(/<filter/g)||[]).length);
