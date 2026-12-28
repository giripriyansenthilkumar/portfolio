import { useCallback, useEffect, useRef, useState } from 'react';

/* ════════════════════════════════════════════════════
   BOAT CANVAS  –  fishing boat arrival + diver dive sequence
════════════════════════════════════════════════════ */
function BoatCanvas({ onDiveStart, diveTriggered }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    boatX: 0,
    boatY: 0,
    sailing: true,
    docked: false,
    diving: false,
    diveRequested: false,
    divePhase: 0,
    diverVisible: false,
    positioned: false,
    completionSent: false,
    splashParticles: [],
    ripples: [],
    waveT: 0,
  });

  useEffect(() => {
    stateRef.current.diveRequested = diveTriggered;
  }, [diveTriggered]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let W, H;
    const S = stateRef.current;
    const BOAT_SCALE = 1.12;

    const resize = () => {
      W = canvas.width = window.innerWidth;
      H = canvas.height = window.innerHeight;
      if (!S.positioned) {
        S.boatX = W + 240;
        S.positioned = true;
      } else if (S.docked) {
        S.boatX = W / 2;
      }
    };
    resize();
    window.addEventListener('resize', resize);

    /* ── Wave height at x ─────────────────────────────── */
    const waveAt = (x) => {
      const t = S.waveT;
      return (
        Math.sin(x * 0.006 + t) * 22 +
        Math.sin(x * 0.012 + t * 1.4) * 12 +
        Math.sin(x * 0.003 + t * 0.55) * 9
      );
    };

    /* ══ REALISTIC SHIP drawing ════════════════════════ */
    const drawBoat = (x, y, sc = 1, angle = 0) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.scale(sc, sc);

      // ── Shadow beneath hull ──
      ctx.shadowColor  = 'rgba(0,0,0,0.55)';
      ctx.shadowBlur   = 22;
      ctx.shadowOffsetY = 8;

      // ── Main hull (deep keel shape) ──
      const hullGrad = ctx.createLinearGradient(-90, -28, 90, 28);
      hullGrad.addColorStop(0,   '#6B2F0A');
      hullGrad.addColorStop(0.25,'#8B4513');
      hullGrad.addColorStop(0.55,'#A0522D');
      hullGrad.addColorStop(0.8, '#7A3410');
      hullGrad.addColorStop(1,   '#4A1E06');
      ctx.fillStyle = hullGrad;
      ctx.beginPath();
      ctx.moveTo(-90, 5);
      ctx.bezierCurveTo(-88, -28, -42, -36, 0, -36);
      ctx.bezierCurveTo(42, -36, 88, -28, 95, 5);
      ctx.bezierCurveTo(85, 22, 42, 30, 0, 30);
      ctx.bezierCurveTo(-42, 30, -85, 22, -90, 5);
      ctx.fill();

      ctx.shadowColor = 'transparent';

      // ── Hull waterline stripe ──
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-88, 2);
      ctx.bezierCurveTo(-50, -8, 50, -8, 88, 2);
      ctx.stroke();

      // ── Red keel accent ──
      ctx.strokeStyle = '#CC2200';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-85, 10);
      ctx.bezierCurveTo(-50, 18, 50, 18, 85, 10);
      ctx.stroke();

      // ── Deck planks ──
      const deckGrad = ctx.createLinearGradient(-78, -38, 78, -48);
      deckGrad.addColorStop(0,   '#B8732A');
      deckGrad.addColorStop(0.5, '#D4894A');
      deckGrad.addColorStop(1,   '#966028');
      ctx.fillStyle = deckGrad;
      ctx.beginPath();
      ctx.moveTo(-78, -36);
      ctx.lineTo(78,  -36);
      ctx.lineTo(72,  -47);
      ctx.lineTo(-72, -47);
      ctx.closePath();
      ctx.fill();

      // Deck plank lines
      ctx.strokeStyle = 'rgba(80,40,10,0.4)';
      ctx.lineWidth = 1.5;
      for (let px = -65; px <= 65; px += 18) {
        ctx.beginPath();
        ctx.moveTo(px, -47); ctx.lineTo(px, -36);
        ctx.stroke();
      }

      // ── Cabin / wheelhouse ──
      const cabinGrad = ctx.createLinearGradient(-28, -75, 28, -47);
      cabinGrad.addColorStop(0, '#C8A060');
      cabinGrad.addColorStop(1, '#8B6030');
      ctx.fillStyle = cabinGrad;
      ctx.beginPath();
      ctx.roundRect(-28, -75, 56, 28, 4);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,220,150,0.3)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Cabin windows
      const windowPositions = [-18, 0, 18];
      windowPositions.forEach(wx => {
        // Window frame
        ctx.fillStyle = '#334';
        ctx.beginPath(); ctx.roundRect(wx - 7, -68, 12, 10, 2); ctx.fill();
        // Glass
        const wGrad = ctx.createLinearGradient(wx-7, -68, wx+5, -58);
        wGrad.addColorStop(0, 'rgba(180,240,255,0.7)');
        wGrad.addColorStop(1, 'rgba(80,140,200,0.5)');
        ctx.fillStyle = wGrad;
        ctx.beginPath(); ctx.roundRect(wx-6, -67, 10, 8, 2); ctx.fill();
        // Window reflection
        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        ctx.beginPath(); ctx.roundRect(wx-5, -66, 3, 3, 1); ctx.fill();
      });

      // ── Railing ──
      ctx.strokeStyle = 'rgba(200,180,140,0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-76, -47); ctx.lineTo(76, -47);
      ctx.stroke();
      for (let rx = -76; rx <= 76; rx += 14) {
        ctx.beginPath();
        ctx.moveTo(rx, -47); ctx.lineTo(rx, -36);
        ctx.stroke();
      }

      // Fishing rods and their fine lines
      ctx.strokeStyle = '#49351f';
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-42, -47); ctx.lineTo(-58, -112);
      ctx.moveTo(48, -47); ctx.lineTo(66, -124);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(190,225,230,0.55)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(-58, -112); ctx.quadraticCurveTo(-78, -80, -70, -34);
      ctx.moveTo(66, -124); ctx.quadraticCurveTo(88, -75, 78, -28);
      ctx.stroke();

      // Deck crates and a bundled fishing net
      ctx.fillStyle = '#6f4a28';
      ctx.fillRect(48, -35, 18, 12);
      ctx.strokeStyle = 'rgba(225,190,130,0.55)';
      ctx.lineWidth = 1;
      ctx.strokeRect(48, -35, 18, 12);
      ctx.strokeStyle = 'rgba(205,220,210,0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-70, -36); ctx.quadraticCurveTo(-54, -56, -38, -36);
      ctx.moveTo(-66, -42); ctx.lineTo(-42, -42);
      ctx.moveTo(-62, -47); ctx.lineTo(-46, -47);
      ctx.stroke();

      // Radio aerial and deck light
      ctx.strokeStyle = '#9b8a6c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(20, -75); ctx.lineTo(20, -112);
      ctx.stroke();
      ctx.fillStyle = '#ffd27a';
      ctx.beginPath(); ctx.arc(20, -113, 2.8, 0, Math.PI * 2); ctx.fill();

      // ── Anchor chain ──
      ctx.strokeStyle = 'rgba(150,130,100,0.45)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(-80, 5); ctx.lineTo(-90, 25);
      ctx.stroke();
      ctx.setLineDash([]);

      // ── Crew silhouette (2 figures on deck) ──
      const drawCrewFigure = (fx) => {
        ctx.fillStyle = 'rgba(30,20,10,0.75)';
        // Body
        ctx.beginPath(); ctx.ellipse(fx, -58, 4, 8, 0, 0, Math.PI*2); ctx.fill();
        // Head
        ctx.beginPath(); ctx.arc(fx, -68, 4, 0, Math.PI*2); ctx.fill();
        // Arm 1
        ctx.strokeStyle = 'rgba(30,20,10,0.7)';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(fx-4,-60); ctx.lineTo(fx-12,-56); ctx.stroke();
        // Arm 2 (raised, pointing)
        ctx.beginPath(); ctx.moveTo(fx+4,-62); ctx.lineTo(fx+10,-56); ctx.stroke();
      };
      drawCrewFigure(-42);
      drawCrewFigure(22);

      ctx.restore();
    };

    /* ── Diver figure (falling / pike-dive) ───────────── */
    const drawFallingDiver = (x, y, angle, phase) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);

      const s = 46;
      const kickL = Math.sin(phase * 3.5) * 0.15;
      const kickR = -kickL;
      const armL = Math.sin(phase * 3.5 + 0.4) * 0.1;

      // Body (wetsuit)
      const bg = ctx.createLinearGradient(-s*0.09, -s*0.32, s*0.09, s*0.18);
      bg.addColorStop(0, '#1a4a6b');
      bg.addColorStop(0.4, '#0d2d45');
      bg.addColorStop(1, '#081a2e');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.ellipse(0, -s*0.07, s*0.09, s*0.3, 0, 0, Math.PI*2);
      ctx.fill();

      // Wetsuit cyan stripe
      ctx.strokeStyle = 'rgba(0,229,255,0.5)';
      ctx.lineWidth = s*0.013;
      ctx.beginPath();
      ctx.moveTo(-s*0.07, -s*0.28);
      ctx.lineTo(-s*0.07,  s*0.1);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo( s*0.07, -s*0.28);
      ctx.lineTo( s*0.07,  s*0.1);
      ctx.stroke();

      // Oxygen tank
      const tg = ctx.createLinearGradient(-s*0.13,-s*0.25, -s*0.06,-s*0.25);
      tg.addColorStop(0,'#c0c8d0'); tg.addColorStop(0.5,'#8898aa'); tg.addColorStop(1,'#5a6878');
      ctx.fillStyle = tg;
      ctx.beginPath(); ctx.roundRect(-s*0.14,-s*0.27, s*0.07,s*0.22, s*0.015); ctx.fill();

      // Head + mask
      const hg = ctx.createRadialGradient(-s*0.01,-s*0.47,0, 0,-s*0.45,s*0.11);
      hg.addColorStop(0,'#3a6a8a'); hg.addColorStop(0.6,'#1a3a55'); hg.addColorStop(1,'#0d2030');
      ctx.fillStyle = hg; ctx.beginPath(); ctx.ellipse(0,-s*0.46,s*0.09,s*0.11,0,0,Math.PI*2); ctx.fill();

      const vg = ctx.createLinearGradient(-s*0.07,-s*0.52, s*0.07,-s*0.38);
      vg.addColorStop(0,'rgba(0,200,255,0.55)'); vg.addColorStop(1,'rgba(0,100,200,0.75)');
      ctx.fillStyle = vg; ctx.beginPath(); ctx.ellipse(s*0.01,-s*0.46,s*0.07,s*0.08,0,0,Math.PI*2); ctx.fill();
      // Visor reflection
      ctx.fillStyle='rgba(255,255,255,0.4)';
      ctx.beginPath(); ctx.ellipse(-s*0.01,-s*0.5,s*0.026,s*0.02,-0.5,0,Math.PI*2); ctx.fill();
      ctx.strokeStyle='rgba(0,229,255,0.8)'; ctx.lineWidth=1.8;
      ctx.beginPath(); ctx.ellipse(s*0.01,-s*0.46,s*0.075,s*0.088,0,0,Math.PI*2); ctx.stroke();

      // Regulator hose
      ctx.strokeStyle='#2a4a60'; ctx.lineWidth=s*0.022;
      ctx.beginPath(); ctx.moveTo(s*0.065,-s*0.43);
      ctx.bezierCurveTo(s*0.13,-s*0.39,s*0.11,-s*0.3,s*0.07,-s*0.23); ctx.stroke();

      // Arms – stretched forward in pike pose, animate the left arm
      ctx.save();
      ctx.translate(-s*0.09,-s*0.25); ctx.rotate(-0.5 + armL*0.4);
      ctx.fillStyle='#1a4a6b';
      ctx.beginPath(); ctx.roundRect(-s*0.03,0,s*0.06,s*0.34,s*0.022); ctx.fill();
      ctx.fillStyle='#0a1e30';
      ctx.beginPath(); ctx.ellipse(0,s*0.36,s*0.042,s*0.036,0,0,Math.PI*2); ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(s*0.09,-s*0.25); ctx.rotate(0.5 - armL*0.4);
      ctx.fillStyle='#1a4a6b';
      ctx.beginPath(); ctx.roundRect(-s*0.03,0,s*0.06,s*0.34,s*0.022); ctx.fill();
      ctx.fillStyle='#0a1e30';
      ctx.beginPath(); ctx.ellipse(0,s*0.36,s*0.042,s*0.036,0,0,Math.PI*2); ctx.fill();
      ctx.restore();

      // Legs
      [[{tx:-s*0.045,rot:kickL},{tx:s*0.045,rot:kickR}]].flat().forEach(({tx,rot}) => {
        ctx.save(); ctx.translate(tx,s*0.18); ctx.rotate(rot);
        ctx.fillStyle='#0d2d45';
        ctx.beginPath(); ctx.roundRect(-s*0.033,0,s*0.066,s*0.36,s*0.022); ctx.fill();
        // Fins
        ctx.fillStyle='#00b8d4';
        ctx.beginPath();
        ctx.moveTo(-s*0.04,s*0.36);
        ctx.bezierCurveTo(-s*0.15,s*0.39,-s*0.17,s*0.5,-s*0.08,s*0.52);
        ctx.bezierCurveTo(-s*0.01,s*0.54,s*0.03,s*0.44,s*0.02,s*0.36);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      });

      // Glow
      const gl = ctx.createRadialGradient(0,0,0,0,0,s*0.65);
      gl.addColorStop(0,'rgba(0,229,255,0.1)'); gl.addColorStop(1,'rgba(0,100,200,0)');
      ctx.fillStyle=gl; ctx.beginPath(); ctx.arc(0,0,s*0.65,0,Math.PI*2); ctx.fill();

      ctx.restore();
    };

    /* ── Splash particles ───────────────────────────── */
    const spawnSplash = (x, y) => {
      for (let i = 0; i < 60; i++) {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI;
        const speed = Math.random() * 8 + 2.5;
        S.splashParticles.push({
          x, y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - Math.random() * 3,
          r: Math.random() * 5 + 1.5,
          al: Math.random() * 0.8 + 0.2,
          life: 1,
          decay: Math.random() * 0.02 + 0.012,
        });
      }
      S.ripples.push({ x, y, r: 4, maxR: 150, life: 1 });
      S.ripples.push({ x, y: y + 14, r: 2, maxR: 90, life: 1 });
      S.ripples.push({ x, y, r: 8, maxR: 52, life: 1, foam: true });
    };

    /* ── Ocean waves ────────────────────────────────── */
    const drawWaves = () => {
      const wY = H * 0.72;

      const og = ctx.createLinearGradient(0, wY, 0, H);
      og.addColorStop(0,   'rgba(142,104,112,0.94)');
      og.addColorStop(0.12,'rgba(49,105,126,0.96)');
      og.addColorStop(0.4, 'rgba(13,66,103,0.97)');
      og.addColorStop(1,   'rgba(3,24,57,0.99)');
      ctx.fillStyle = og;
      ctx.beginPath();
      ctx.moveTo(0, wY);
      for (let x = 0; x <= W; x += 5) ctx.lineTo(x, wY + waveAt(x));
      ctx.lineTo(W, H); ctx.lineTo(0, H);
      ctx.closePath(); ctx.fill();

      // Sunset light breaks into shifting fragments across the surface.
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const reflection = ctx.createRadialGradient(W / 2, wY, 0, W / 2, wY, W * 0.27);
      reflection.addColorStop(0, 'rgba(255,190,139,0.3)');
      reflection.addColorStop(0.42, 'rgba(255,158,125,0.12)');
      reflection.addColorStop(1, 'rgba(255,158,125,0)');
      ctx.fillStyle = reflection;
      ctx.fillRect(0, wY - 20, W, H - wY + 20);
      for (let i = 0; i < 26; i++) {
        const depth = (i + 1) / 27;
        const y = wY + depth * H * 0.23 + Math.sin(S.waveT * 1.3 + i) * 3;
        const spread = 12 + depth * W * 0.13;
        const x = W / 2 + Math.sin(S.waveT * 0.45 + i * 0.7) * spread * 0.35;
        const width = (18 + ((i * 17) % 35)) * (1 + depth);
        ctx.strokeStyle = `rgba(255,204,157,${0.19 * (1 - depth)})`;
        ctx.lineWidth = 1 + depth * 1.5;
        ctx.beginPath();
        ctx.moveTo(x - width / 2, y);
        ctx.quadraticCurveTo(x, y + Math.sin(S.waveT + i) * 2, x + width / 2, y);
        ctx.stroke();
      }
      ctx.restore();

      // Surface gloss
      ctx.strokeStyle='rgba(255,215,181,0.52)'; ctx.lineWidth=2.2;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 5) {
        if (x===0) ctx.moveTo(x, wY + waveAt(x));
        else       ctx.lineTo(x, wY + waveAt(x));
      }
      ctx.stroke();

      // Second wave layer
      ctx.strokeStyle='rgba(151,213,225,0.25)'; ctx.lineWidth=1.8;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 5) {
        const y2 = wY + Math.sin(x*0.009 + S.waveT*0.75 + 1.2)*15 + Math.sin(x*0.018 + S.waveT)*7;
        if (x===0) ctx.moveTo(x, y2); else ctx.lineTo(x, y2);
      }
      ctx.stroke();

      // Foam flecks
      ctx.fillStyle='rgba(235,228,218,0.32)';
      for (let i=0; i<12; i++) {
        const fx = (i/12)*W + Math.sin(S.waveT*0.5 + i*0.8)*30;
        const fy = wY + waveAt(fx) + Math.sin(S.waveT + i) * 2;
        ctx.beginPath(); ctx.ellipse(fx, fy, 4 + (i % 5) * 2, 1.5, 0, 0, Math.PI*2); ctx.fill();
      }
    };

    /* ── Boat wake ──────────────────────────────────── */
    const drawWake = (x, y) => {
      if (!S.sailing && !S.diving) return;
      ctx.save(); ctx.globalAlpha = 0.28;
      for (let i = 1; i <= 6; i++) {
        ctx.strokeStyle = `rgba(200,240,255,${0.28 - i*0.04})`;
        ctx.lineWidth = i * 2.5;
        ctx.beginPath();
        ctx.moveTo(x + 88, y + 8);
        ctx.bezierCurveTo(x+140+i*22, y+8, x+170+i*24, y+18+i*4, x+240+i*32, y+28+i*6);
        ctx.stroke();
      }
      ctx.restore();
    };

    let animId;
    const frame = () => {
      ctx.clearRect(0, 0, W, H);
      S.waveT += 0.016;

      const wY = H * 0.72;
      // Boat sits on water – hull bottom at wY
      // Hull bottom (in boat local) at +30*sc, so: boatY + 30*sc = wY + waveAt
      const sc = BOAT_SCALE;
      const wH = waveAt(S.boatX);
      S.boatY = wY + wH - 30 * sc;
      const boatAngle = Math.atan2(
        waveAt(S.boatX + 20) - waveAt(S.boatX - 20),
        40,
      ) * 0.35;

      if (!S.docked) {
        S.boatX -= 3.8;
        if (S.boatX <= W / 2) {
          S.boatX = W / 2;
          S.docked = true;
          S.sailing = false;
          S.diverVisible = true;
        }
      }

      if (S.docked && S.diveRequested && !S.diving) {
        S.diving = true;
        S.divePhase = 0;
      }

      /* ── Draw scene ── */
      drawWaves();
      drawWake(S.boatX, S.boatY);

      // Boat (behind diver splash)
      drawBoat(S.boatX, S.boatY, sc, boatAngle);

      /* ── Diver arc ── */
      if (S.diverVisible && !S.diving) {
        drawFallingDiver(
          S.boatX,
          S.boatY - 47 * sc - 34,
          0,
          S.waveT,
        );
      } else if (S.diving && S.diverVisible) {
        S.divePhase += 1;
        const t = S.divePhase;

        if (t < 130) {
          const p = t / 130;
          const startX = S.boatX;
          const startY = S.boatY - 47 * sc - 34;
          const endX   = S.boatX;
          const endY   = wY + waveAt(S.boatX) + 18;
          const ctrlX  = S.boatX + 12;
          const ctrlY  = S.boatY - 172;

          const bx = (1-p)**2 * startX + 2*(1-p)*p*ctrlX + p**2 * endX;
          const by = (1-p)**2 * startY + 2*(1-p)*p*ctrlY + p**2 * endY;

          // Tangent = direction of travel
          const tdx = 2*(1-p)*(ctrlX-startX) + 2*p*(endX-ctrlX);
          const tdy = 2*(1-p)*(ctrlY-startY) + 2*p*(endY-ctrlY);
          const ang = Math.atan2(tdy, tdx) + Math.PI / 2;

          drawFallingDiver(bx, by, ang, t);

          if (t === 124) spawnSplash(S.boatX, wY + waveAt(S.boatX));
        } else {
          S.diverVisible = false;
          if (!S.completionSent) {
            S.completionSent = true;
            onDiveStart();
          }
        }
      }

      /* ── Splash particles ── */
      S.splashParticles = S.splashParticles.filter(p => p.life > 0);
      S.splashParticles.forEach(p => {
        p.x  += p.vx * 0.86;
        p.vy += 0.22;
        p.y  += p.vy * 0.86;
        p.life -= p.decay;
        const col = `rgba(120,220,255,${p.al * p.life})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI*2);
        ctx.fillStyle = col; ctx.fill();
        // droplet highlight
        ctx.fillStyle = `rgba(255,255,255,${p.al*p.life*0.4})`;
        ctx.beginPath(); ctx.arc(p.x-p.r*0.3, p.y-p.r*0.3, p.r*0.4, 0, Math.PI*2); ctx.fill();
      });

      /* ── Ripples ── */
      S.ripples = S.ripples.filter(r => r.life > 0);
      S.ripples.forEach(r => {
        r.r   += (r.maxR - r.r) * 0.04;
        r.life -= 0.013;
        ctx.save();
        ctx.translate(r.x, r.y);
        ctx.scale(1, 0.3);
        ctx.beginPath(); ctx.arc(0, 0, r.r, 0, Math.PI*2);
        ctx.strokeStyle = `rgba(140,230,255,${r.life * (r.foam ? 0.8 : 0.55)})`;
        ctx.lineWidth = r.foam ? 5 : 2.5;
        if (r.foam) {
          ctx.fillStyle = `rgba(220,250,255,${r.life * 0.18})`;
          ctx.fill();
        }
        ctx.stroke();
        ctx.restore();
      });

      animId = requestAnimationFrame(frame);
    };

    frame();
    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animId);
    };
  }, [onDiveStart]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'absolute', inset: 0,
        width: '100%', height: '100%',
        pointerEvents: 'none', zIndex: 5,
      }}
    />
  );
}

/* ── Stars ── */
function Stars() {
  const stars = Array.from({ length: 90 }, (_, i) => ({
    id: i,
    left: Math.random() * 100,
    top: Math.random() * 42,
    size: Math.random() * 1.6 + 0.6,
    delay: Math.random() * 5,
    dur: Math.random() * 4 + 1.5,
    opacity: Math.random() * 0.35 + 0.08,
  }));

  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}>
      {stars.map(s => (
        <div key={s.id} style={{
          position: 'absolute',
          left: s.left + '%', top: s.top + '%',
          width: s.size + 'px', height: s.size + 'px',
          borderRadius: '50%', background: 'white',
          animation: `winkle ${s.dur}s ${s.delay}s ease-in-out infinite`,
          opacity: s.opacity,
        }} />
      ))}
      <style>{`
        @keyframes winkle {
          0%,100% { opacity: 0.7; transform: scale(1); }
          50% { opacity: 0.05; transform: scale(0.4); }
        }
      `}</style>
    </div>
  );
}

/* ════════════════════════════════════════════
   MAIN WelcomeScreen
════════════════════════════════════════════ */
export default function WelcomeScreen({ onEnter }) {
  const [diveTriggered, setDiveTriggered] = useState(false);
  const [exiting, setExiting] = useState(false);
  const diveTriggeredRef = useRef(false);

  const handleDiveStart = useCallback(() => {
    setExiting(true);
    setTimeout(() => onEnter(), 1500);
  }, [onEnter]);

  const handleClick = useCallback(() => {
    if (diveTriggeredRef.current) return;
    diveTriggeredRef.current = true;
    setDiveTriggered(true);
  }, []);

  useEffect(() => {
    if (diveTriggered) return undefined;
    const onKey = (e) => {
      if (['Enter', ' ', 'ArrowDown'].includes(e.key)) handleClick();
    };
    const onPointer = () => handleClick();
    const onWheel = () => handleClick();
    const onTouch = () => handleClick();
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onPointer, { once: true, passive: true });
    window.addEventListener('wheel', onWheel, { once: true, passive: true });
    window.addEventListener('touchstart', onTouch, { once: true, passive: true });
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onPointer);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouch);
    };
  }, [diveTriggered, handleClick]);

  return (
    <div
      className={`welcome-screen${exiting ? ' exit' : ''}`}
      style={{ background: 'radial-gradient(ellipse at 50% 35%, #001e48 0%, #00082a 55%, #000510 100%)' }}
    >
      <Stars />
      <BoatCanvas onDiveStart={handleDiveStart} diveTriggered={diveTriggered} />

      <div className="welcome-content" style={{ zIndex: 15 }}>
        <p className="welcome-greeting">Welcome to the deep</p>
        <h1 className="welcome-name">Giripriyan S</h1>
        <p className="welcome-title">AI &amp; Machine Learning Developer</p>
        <p className="welcome-tag">
          Coimbatore, India &nbsp;·&nbsp; B.Tech AIML &nbsp;·&nbsp; Intel® Unnati 2025
        </p>
        <div className="welcome-btn-wrap">
          <button
            className="dive-btn"
            id="dive-btn"
            onClick={handleClick}
            disabled={diveTriggered}
            style={diveTriggered ? { opacity: 0.55, pointerEvents: 'none' } : {}}
          >
            {diveTriggered ? '⬇ DIVING…' : '⬇ DIVE IN ⬇'}
          </button>
          <span className="dive-hint">
            {diveTriggered ? 'Watch the diver leap!' : 'The boat is sailing in · click anywhere to dive'}
          </span>
        </div>
      </div>
    </div>
  );
}
