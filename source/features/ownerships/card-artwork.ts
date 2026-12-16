type Context = CanvasRenderingContext2D;

export const ink = "#171a22";
export const blush = "#fff1f3";
export const accent = "#fe4e4b";

function paper(ctx: Context, fill: string | CanvasGradient) {
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
}

function rule(ctx: Context, x: number, y: number, length: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = "#958d81";
  ctx.lineWidth = 1.2;
  ctx.stroke(new Path2D(`M-${length / 2} 0H-14 M14 0H${length / 2} M-6 0L0 -6 6 0 0 6Z`));
  ctx.restore();
}

export function classic(ctx: Context, back: boolean) {
  ctx.save();
  paper(ctx, "#fffefa");
  ctx.strokeStyle = "#524c44";
  ctx.lineWidth = 2;
  ctx.strokeRect(25, 25, 1000, 550);
  ctx.lineWidth = 1;
  ctx.strokeStyle = "#bcb5a9";
  ctx.strokeRect(33, 33, 984, 534);
  if (back) {
    // Mirror the same engraved fan in the four corners.
    for (const sx of [1, -1]) for (const sy of [1, -1]) {
      ctx.save();
      ctx.translate(525, 300);
      ctx.scale(sx, sy);
      ctx.translate(-492, -267);
      ctx.strokeStyle = "#958d8170";
      for (let i = 0; i < 32; i++) {
        ctx.beginPath();
        ctx.moveTo(0, 180 - i * 4);
        ctx.bezierCurveTo(10 + i * 3, 12, 12, 10 + (31 - i) * 3, 56 + i * 4, 0);
        ctx.stroke();
      }
      ctx.restore();
    }
    rule(ctx, 525, 403, 186);
  } else {
    rule(ctx, 347, 295, 526);
    ctx.translate(645, 300);
    ctx.rotate(Math.PI / 2);
    rule(ctx, 0, 0, 438);
  }
  ctx.restore();
}

export function graphite(ctx: Context, back: boolean) {
  ctx.save();
  const ground = ctx.createLinearGradient(420, 560, 980, 0);
  ground.addColorStop(0, "#101115");
  ground.addColorStop(.65, "#23252c");
  ground.addColorStop(1, "#09090c");
  paper(ctx, ground);
  // Slowly shift both control points to fold the individual threads into silk.
  if (!back) {
    ctx.translate(306, -342);
    ctx.scale(.94, 1.1);
  }
  const shine = ctx.createLinearGradient(220, 560, 1060, 100);
  shine.addColorStop(0, "#ffffff00");
  shine.addColorStop(.32, "#ffffff50");
  shine.addColorStop(.48, "#ffffffc9");
  shine.addColorStop(.62, "#ffffff28");
  shine.addColorStop(.88, "#ffffffad");
  shine.addColorStop(1, "#ffffff10");
  ctx.strokeStyle = shine;
  ctx.lineWidth = 1.25;
  for (let i = 0; i <= 90; i++) {
    const t = i / 90;
    ctx.beginPath();
    ctx.moveTo(-50, 635 + t * 178);
    ctx.bezierCurveTo(660, 400 - t * 440, 465 + t * 420, 760, 795 + t * 38, 286 + t * 110);
    ctx.bezierCurveTo(930 - t * 160, 90, 772 + t * 243, 6 + t * 310, 1160, -128 + t * 330);
    ctx.stroke();
  }
  ctx.restore();
}

// A botanical engraving built from layered, tapered petals and curved veins.
function flower(ctx: Context, x: number, y: number, scale: number, angle: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.rotate(angle);
  const wash = ctx.createRadialGradient(0, 0, 12, 0, 0, 324);
  wash.addColorStop(0, "#ffcfcc");
  wash.addColorStop(.68, blush);
  wash.addColorStop(1, "#fffafa");
  for (let layer = 0; layer < 3; layer++) {
    const count = 9 - layer;
    for (let i = 0; i < count; i++) {
      ctx.save();
      ctx.rotate(2 * Math.PI * i / count + layer * .4);
      const length = (1 - layer * .23) * (1 + .12 * Math.sin(i * 5));
      ctx.scale(length, length);
      const petal = new Path2D("M0 0C-32 -100 -165 -194 -77 -278C-41 -312 -28 -287 8 -307C84 -347 133 -259 88 -168Q21 -74 0 0Z");
      ctx.fillStyle = wash;
      ctx.fill(petal);
      ctx.strokeStyle = "#bb716877";
      ctx.lineWidth = 1.6;
      ctx.stroke(petal);
      ctx.clip(petal);
      ctx.strokeStyle = "#bb71683d";
      ctx.lineWidth = 1;
      for (let j = -16; j <= 16; j++) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(j * 2, -104, j * 9 - 34, -182, j * 6 + 18, -316 + 54 * Math.sin(j * .2));
        ctx.stroke();
      }
      ctx.restore();
    }
  }
  ctx.restore();
}

export function delicate(ctx: Context, back: boolean) {
  ctx.save();
  paper(ctx, back ? blush : "#fffdfc");
  if (back) {
    flower(ctx, 5, 18, .96, .15);
    flower(ctx, 1048, 600, .95, 1.7);
  } else {
    ctx.fillStyle = blush;
    ctx.fillRect(0, 0, 380, 600);
    flower(ctx, 6, 0, .84, .77);
    flower(ctx, 262, 648, .53, .4);
    ctx.strokeStyle = "#bc817b";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(47, 58, 304, 484, 152);
    ctx.fillStyle = "#fff";
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}
