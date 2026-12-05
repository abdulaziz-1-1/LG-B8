/* The panorama is painted once when the local light changes. */
(function (w) {
  'use strict';
  var palettes = {
    dawn:['#aacdcb','#ffdeac','#fff0c7','#cb8b84','#a86655','#d69059','#c9764b','#81aaa4','#285d58'],
    day:['#80c6c4','#ffe4aa','#fff5c6','#ca9b82','#ba7553','#e3a969','#c67c48','#62a8a1','#205650'],
    sunset:['#dca9ac','#f7d1a3','#fff0af','#be7880','#a26061','#db9565','#bd7353','#8bada0','#345b56'],
    night:['#838fad','#dfbac1','#ffebc4','#9f8293','#866471','#c39182','#976f70','#7eaaad','#364e5d']
  };
  w.paintOasis = function (canvas, period) {
    if (!canvas || !canvas.getContext) return;
    var ctx=canvas.getContext('2d'), p=palettes[period], width=canvas.width, height=canvas.height, seed=83;
    function random(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;}
    function shape(points, color) {
      ctx.beginPath();ctx.moveTo(points[0],points[1]);
      for(var i=2;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);
      ctx.closePath();ctx.fillStyle=color;ctx.fill();
    }
    function stroke(x,y,a,b,c,d,ink,weight) {
      ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(a,b,c,d);
      ctx.strokeStyle=ink;ctx.lineWidth=weight;ctx.stroke();
    }
    var sky=ctx.createLinearGradient(0,0,0,285);
    sky.addColorStop(0,p[0]);sky.addColorStop(1,p[1]);ctx.fillStyle=sky;ctx.fillRect(0,0,width,height);
    var sunX={dawn:420,day:515,sunset:600,night:520}[period], sunY={dawn:135,day:80,sunset:144,night:88}[period];
    ctx.beginPath();ctx.arc(sunX,sunY,period==='night'?34:56,0,2*Math.PI);ctx.fillStyle=p[2];ctx.fill();
    if(period==='night')for(var st=0;st<65;st++){ctx.fillRect(random()*width,random()*125,1+random(),1+random());}
    else for(var cl=0;cl<36;cl++){var cloudX=random()*width, cloudY=20+random()*105;stroke(cloudX,cloudY,cloudX+23,cloudY-1,cloudX+40+random()*50,cloudY,'rgba(255,244,220,.23)',1+random()*2);}
    function ridge(base,amplitude,phase,color) {
      var a=[-4,height,-4,base];
      for(var x=0;x<width+9;x+=7)a.push(x,base+Math.sin(x/78+phase)*amplitude+Math.sin(x/26)*amplitude*.24+random()*3);
      a.push(width+9,height);shape(a,color);
    }
    ridge(216,16,2,p[3]);
    // Continuous strata on the flat-topped sandstone formations.
    function mesa(x,y,scale) {
      ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
      shape([-40,105,0,76,17,62,26,25,37,24,39,10,86,10,92,3,156,3,164,18,180,21,189,43,203,52,216,78,260,104],p[4]);
      shape([39,10,86,10,92,3,156,3,147,13,123,14,115,33,104,35,95,65,72,83,16,94,39,59,45,36],p[5]);
      for(var i=0;i<15;i++){var xx=45+random()*86,yy=13+random()*37;stroke(xx,yy,xx+2,yy+4,xx-4,yy+12,'rgba(102,56,52,.24)',1+random());}
      ctx.restore();
    }
    mesa(-50,117,1.12);mesa(205,156,.61);mesa(680,155,.57);mesa(893,120,.9);
    ridge(235,11,1.1,p[5]);
    // A stepped village and small lookout tower sit on the bank.
    function house(x,y,b,h) {
      ctx.fillStyle=p[5];ctx.fillRect(x,y,b,h);ctx.fillStyle=p[4];ctx.fillRect(x+b*.69,y,b*.31,h);
      ctx.fillStyle=p[8];ctx.globalAlpha=.7;
      for(var k=0;k<3;k++)ctx.fillRect(x+3+b*.18*k,y+4,2,4);
      ctx.globalAlpha=1;
    }
    for(var v=0;v<15;v++){var bx=510+v*8,by=228+Math.sin(v)*3,bw=12+random()*12,bh=9+random()*12;house(bx,by-bh,bw,bh);}
    house(570,192,12,33);shape([568,192,576,186,584,192],p[4]);
    ridge(256,10,3,p[6]);
    ctx.beginPath();ctx.moveTo(0,270);ctx.bezierCurveTo(330,260,515,239,752,258);
    ctx.bezierCurveTo(840,266,679,270,677,278);ctx.bezierCurveTo(660,288,1000,301,1120,288);
    ctx.lineTo(width,height);ctx.lineTo(0,height);ctx.closePath();ctx.fillStyle=p[7];ctx.fill();
    for(var water=0;water<210;water++){
      var wx=random()*width,wy=285+random()*120;
      stroke(wx,wy,wx+7,wy-.6,wx+12+random()*15,wy,'rgba(255,232,184,.34)',1);
    }
    shape([-2,315,70,305,164,308,210,318,251,319,318,331,432,334,498,345,559,346,632,362,724,367,844,400,-2,400],p[8]);
    function palm(x,y,s,lean) {
      ctx.save();ctx.translate(x,y);ctx.scale(s,s);var ink=p[8],tx=lean,ty=-120;
      shape([-5,1,-2,-34,tx-1,-91,tx-3,ty,tx+2,ty,tx+5,-96,6,-35,10,0],ink);
      for(var j=0;j<12;j++){
        var angle=(-163+j*14)*Math.PI/180,extent=49+(j%3)*7;
        var dx=Math.cos(angle)*extent,dy=Math.sin(angle)*extent*.62+19,controlX=dx*.58,controlY=dy*.60-20;
        stroke(tx,ty,tx+controlX,ty+controlY,tx+dx,ty+dy,ink,2);
        for(var leaf=2;leaf<13;leaf++){
          var t=leaf/13,fx=tx+2*(1-t)*t*controlX+t*t*dx,fy=ty+2*(1-t)*t*controlY+t*t*dy;
          var hang=3+Math.sin(t*Math.PI)*15;
          shape([fx,fy,fx+Math.sign(dx)*4,fy+1,fx+Math.sign(dx)*7,fy+hang],ink);
        }
      }
      ctx.restore();
    }
    for(var bank=0;bank<21;bank++){var px=378+bank*7;palm(px,244+Math.sin(bank)*3,.12+random()*.13,(random()-.5)*21);}
    palm(58,313,1.6,16);palm(104,318,1.10,-8);palm(257,328,.58,-13);
    for(var bird=0;bird<5;bird++){
      var xx=275+bird*16,yy=82+Math.sin(bird)*8;
      stroke(xx-5,yy-2,xx-2,yy-3,xx,yy+1,p[8],1.2);
      stroke(xx,yy+1,xx+3,yy-3,xx+6,yy-3,p[8],1.2);
    }
    // Sparse ink grain breaks up broad flat colors without animated GPU effects.
    for(var grain=0;grain<9000;grain++){
      ctx.fillStyle=grain%2?'rgba(59,43,46,.055)':'rgba(255,240,200,.11)';
      ctx.fillRect(random()*width,random()*height,1+random()*1.3,1);
    }
  };
  w.paintSession = function (canvas, mode) {
    var ctx = canvas.getContext('2d');
    var cinema = mode === 'cinema';
    var color = cinema ? '#ffcea3' : '#65f4d4';
    var sky = ctx.createLinearGradient(0,0,0,400);
    sky.addColorStop(0,cinema ? '#211a32' : '#071b2e');
    sky.addColorStop(.67,cinema ? '#a86464' : '#184d56');
    sky.addColorStop(1,cinema ? '#261d35' : '#081e31');
    ctx.fillStyle=sky;
    ctx.fillRect(0,0,1120,400);
    function shape(points, fill) {
      ctx.beginPath();
      ctx.moveTo(points[0],points[1]);
      for (var i=2;i<points.length;i+=2) ctx.lineTo(points[i],points[i+1]);
      ctx.closePath();
      ctx.fillStyle=fill;
      ctx.fill();
    }
    function line(x,y,toX,toY,stroke,width) {
      ctx.beginPath();
      ctx.moveTo(x,y);
      ctx.lineTo(toX,toY);
      ctx.strokeStyle=stroke;
      ctx.lineWidth=width;
      ctx.stroke();
    }
    var horizon=255;
    ctx.fillStyle=color;
    for (var i=0;i<58;i++) {
      ctx.globalAlpha=.15+((i*23)%43)/100;
      ctx.fillRect((i*197+83)%1000,(i*61+17)%147,1+i%3,1+i%3);
    }
    ctx.globalAlpha=1;
    var glow=ctx.createRadialGradient(495,182,20,495,182,235);
    glow.addColorStop(0,cinema ? 'rgba(255,180,123,.84)' : 'rgba(70,254,216,.52)');
    glow.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=glow;
    ctx.fillRect(124,0,800,370);
    if (cinema) {
      ctx.fillStyle='#ffceaa';
      ctx.beginPath();
      ctx.arc(290,157,74,0,2*Math.PI);
      ctx.fill();
      shape([0,249,78,201,167,210,245,235,322,215,412,243,524,218,698,253,843,239,1120,258,1120,400,0,400],'#563851');
      shape([0,280,140,251,234,266,351,237,497,261,647,241,805,268,1120,256,1120,400,0,400],'#291e37');
      var beam=ctx.createLinearGradient(190,340,750,206);
      beam.addColorStop(0,'rgba(255,209,159,.08)');
      beam.addColorStop(1,'rgba(255,209,159,.43)');
      shape([186,333,472,121,701,155,729,279],beam);
      shape([466,113,761,148,761,276,466,247],'#231c30');
      shape([475,121,751,155,751,267,475,240],'#f6c7ac');
      shape([475,199,525,166,573,181,626,157,685,207,711,193,751,223,751,267,475,240],'#ba795e');
      shape([475,216,542,189,598,216,642,190,720,229,751,218,751,267,475,240],'#714b58');
      line(476,250,476,321,'#20192c',5);
      line(753,278,753,327,'#20192c',5);
      for (var lamp=0;lamp<11;lamp++) {
        var x=196+lamp*62;
        ctx.fillStyle=lamp%2 ? '#b66c64' : '#ffd093';
        ctx.fillRect(x,345+(x%7)*3,15,3);
      }
    } else {
      shape([0,horizon,1120,horizon,1120,400,0,400],'#0d293b');
      for(var grid=-4;grid<=9;grid++) line(518,horizon,grid*180,400,'rgba(111,236,215,.27)',1);
      for(var lane=1;lane<=9;lane++) {
        var y=horizon+lane*lane*1.8;
        line(0,y,1120,y,'rgba(111,236,215,.22)',1);
      }
      var towers=[[94,114,64],[184,181,103],[292,96,72],[382,149,59],[555,112,84],[655,168,108],[785,129,95]];
      towers.forEach(function (tower,index) {
        var x=tower[0], y=tower[1], wide=tower[2], depth=18;
        shape([x,y,x+wide,y-11,x+wide+depth,y+9,x+depth,y+20],'#297677');
        shape([x,y,x+depth,y+20,x+depth,horizon+35,x,horizon+23],'#0b2c46');
        shape([x+depth,y+20,x+wide+depth,y+9,x+wide+depth,horizon+21,x+depth,horizon+35],'#154c60');
        line(x+depth,y+20,x+wide+depth,y+9,index%2 ? '#6ee3d3' : '#ffc383',2);
        for(var stripe=1;stripe<=3;stripe++) {
          var row=y+20+stripe*14;
          if(row<horizon) line(x+depth+8,row,x+wide+depth-7,row-8,'rgba(119,239,221,.44)',2);
        }
      });
      line(10,379,198,346,'#70f0d6',3);
      line(198,346,305,346,'#70f0d6',3);
      line(305,346,392,304,'#70f0d6',3);
      line(610,382,696,336,'#f9bc87',3);
      line(696,336,838,336,'#f9bc87',3);
    }
  };
}(window));
