// The lens assert's scenarios (order 1.3). Page side: items for the media
// kit's runner (tools/media/runner.js), staged through the room's adapter
// (tools/media/adapter.js), so they run the same on untouched V1 and on our
// build. Each stages its place, then calls `watch()`, which starts the lens
// assert (tools/gate/lens/assert.js) from that frame: the staging's own
// teleports are not play, and are not checked.
//
// expect: 'clean'  no frame may put the lens inside a thing
//         'caught' the lens must be found inside the thing named by `inside`
//                  (the test that the assert can fail at all)
//         'clean' with item 'A6' is the talk under cover, which V1 fails
//
// Coordinates are game metres (x east, z south); body yaw 0 faces south.
window.LENS_SCENARIOS = (() => {
  const watch = () => { window.__lens.install(); window.__lens.reset(); };

  /** the static cylinder (a yurt) of radius above minR nearest to (x, z), from the game's own colliders */
  const yurtNear = (g, x, z, minR = 2.5) => {
    let best = null;
    g.physics.world.colliders.forEach((c) => {
      const e = g.physics.entries.get(c.handle);
      if (!e || !(e.group & 2) || c.shape.type !== 10 || c.shape.radius < minR) return;
      const t = c.translation();
      const d = Math.hypot(t.x - x, t.z - z);
      if (!best || d < best.d) best = { x: t.x, y: t.y, z: t.z, r: c.shape.radius, d };
    });
    return best;
  };

  /** photo mode's lens driven by its script: round and round, down to the ground and up, in close and out, the point walked */
  const photoSweep = async (g, M) => {
    const legs = [
      { yaw: 2.2, dist: -6 }, { yaw: 2.2, pitch: -0.6 }, { yaw: -2.2, pitch: 1.2, dist: 6 }, { yaw: 1.6, dist: -8, pitch: -0.5 },
      { mz: 3, yaw: 0.8 }, { mx: 3, yaw: -1.2, dist: 4 }, { mz: -3, mx: -3, dist: -6 }, { yaw: 3, pitch: -0.8 },
    ];
    for (const l of legs) {
      g.photo.script = l;
      await M.secs(1.5);
    }
    g.photo.script = null;
  };

  return [
    {
      id: 'lens/ride', name: 'a clear ride', expect: 'clean', hour: 10.5,
      // the Wolf Road west of the crossroads, at a gallop, then reined in
      async setup(M, A) {
        A.progress('mq_stones');
        A.clear();
        A.ride(-30, -2, -Math.PI / 2);
        await M.secs(1);
        watch();
        A.stick({ moveY: 1, hold: ['sprint'] });
        await M.secs(8);
        A.stick(null);
        await M.secs(2);
      },
    },
    {
      id: 'lens/bow', name: 'drawing the bow on foot', expect: 'clean', hour: 10.5,
      // the shooting line at Aq Bulaq, at the middle butt: swap to the bow (first person), draw, loose, draw again, put it away
      async setup(M, A) {
        A.progress('mq_stones');
        A.clear();
        A.place(22, 96, Math.atan2(8.8 - 22, 90.6 - 96));
        await M.secs(1);
        watch();
        await A.tap('swap', M);
        await M.secs(0.6);
        A.stick({ hold: ['fire'] });
        await M.secs(1);
        A.stick(null);
        await M.secs(0.5);
        A.stick({ hold: ['fire'] });
        await M.secs(1);
        A.stick(null);
        await M.secs(0.5);
        await A.tap('swap', M);
        await M.secs(1);
      },
    },
    {
      id: 'lens/javelin', name: 'drawing the javelin on foot', expect: 'clean', hour: 10.5,
      // the same line with Iron-Tipped Javelins equipped: swap, throw twice, put them away
      async setup(M, A) {
        const g = A.g;
        A.progress('mq_stones');
        g.logic.add('jav_iron');
        g.logic.equip('jav_iron');
        A.clear();
        A.place(22, 96, Math.atan2(8.8 - 22, 90.6 - 96));
        await M.secs(1);
        watch();
        await A.tap('swap', M);
        await M.secs(0.6);
        A.stick({ hold: ['fire'] });
        await M.secs(1);
        A.stick(null);
        await M.secs(0.8);
        A.stick({ hold: ['fire'] });
        await M.secs(1);
        A.stick(null);
        await M.secs(0.8);
        await A.tap('swap', M);
        await M.secs(1);
      },
    },
    {
      id: 'lens/get-down', name: 'getting down beside a wall', expect: 'clean', hour: 10.5,
      // the yurt at the camp's west edge (19, 76): the horse stands along its wall, the wall on the side
      // the rider steps down to; he walks on a stride, stops and gets down
      async setup(M, A) {
        const g = A.g;
        A.progress('mq_stones');
        A.clear();
        const y = yurtNear(g, 19, 76);
        const th = Math.PI * 1.25; // the yurt's south-west side, open grass
        const gap = 1.8; // horse's middle to the wall
        const hx = y.x + Math.sin(th) * (y.r + gap), hz = y.z + Math.cos(th) * (y.r + gap);
        // facing along the wall, so the near side (where Player.dismount steps down) is toward the yurt
        A.ride(hx, hz, th + Math.PI / 2);
        await M.secs(1.5);
        watch();
        A.stick({ moveY: 0.3 });
        await M.secs(0.6);
        A.stick(null);
        await M.secs(1);
        await A.tap('interact', M);
        await M.secs(2.5);
        window.__lensNote = { yurt: [y.x, y.z, y.r], mounted: g.player.mounted, rider: [g.player.pos.x, g.player.pos.z] };
      },
    },
    {
      id: 'lens/rock', name: 'a lens pushed into a rock', expect: 'caught', inside: 'rock', hour: 10.5,
      // the test: the nearest boulder to the camp, the lens held at its heart through the rig's cinematic override, raw (a staged shot is kept out of rock)
      async setup(M, A) {
        const g = A.g;
        A.progress('mq_stones');
        A.clear();
        let rock = null;
        for (const p of g.world.flora.placed) {
          if (p.kind !== 'rock' || p.r < 0.8) continue;
          const d = Math.hypot(p.x - 30, p.z - 90);
          if (!rock || d < rock.d) rock = { x: p.x, y: p.y + p.r * 0.2, z: p.z, r: p.r, d };
        }
        A.place(rock.x + rock.r + 5, rock.z, -Math.PI / 2);
        await M.secs(1);
        M.cam({ pos: [rock.x, rock.y, rock.z], at: [rock.x + 10, rock.y, rock.z], raw: true });
        await M.secs(0.5);
        watch();
        await M.secs(1);
        M.camFree();
        window.__lensNote = { rock: [rock.x, rock.y, rock.z, rock.r] };
      },
    },
    {
      id: 'lens/body', name: 'a lens pushed into a body', expect: 'caught', inside: 'person', hour: 10.5,
      // the test for bodies: the lens held at the smith's chest, the rider a few strides off
      async setup(M, A) {
        const g = A.g;
        A.progress('mq_stones');
        A.clear();
        const p = g.people.list.find((v) => v.id === 'smith');
        A.place(p.x + 4, p.z + 4, Math.atan2(-4, -4));
        await M.secs(1);
        const cy = p.y + 1.25 * (p.human.scale || 1);
        M.cam({ pos: [p.x, cy, p.z], at: [p.x + 4, cy, p.z + 4], raw: true });
        await M.secs(0.5);
        watch();
        await M.secs(1);
        M.camFree();
        window.__lensNote = { smith: [p.x, cy, p.z] };
      },
    },
    {
      id: 'lens/animal', name: 'a lens pushed into an animal', expect: 'caught', inside: 'the horse', hour: 10.5,
      // the test for animals: the rider on foot, the lens held in his own horse's barrel where he grazes beside him
      async setup(M, A) {
        const g = A.g;
        A.progress('mq_stones');
        A.clear();
        A.place(30, 120, 0);
        await M.secs(1);
        const s = g.steed;
        M.cam({ pos: [s.x, s.y + 1.1, s.z], at: [g.player.pos.x, s.y + 1.1, g.player.pos.z], raw: true });
        await M.secs(0.5);
        watch();
        await M.secs(1);
        M.camFree();
        window.__lensNote = { horse: [s.x, s.y + 1.1, s.z], visible: s.visible };
      },
    },
    {
      id: 'lens/talk-cover', name: 'a talk under cover', expect: 'clean', item: 'A6', hour: 10.5,
      // Sarybai the elder by his yurt at Aq Bulaq: the rider walks up between the elder and the yurt and talks;
      // the talk camera frames the elder over the rider's shoulder (game.ts, "a conversation frames the speaker")
      async setup(M, A) {
        const g = A.g;
        A.progress('mq_stones');
        A.clear();
        const p = g.people.list.find((v) => v.id === 'elder');
        const y = yurtNear(g, p.x, p.z);
        const dx = y.x - p.x, dz = y.z - p.z, dl = Math.hypot(dx, dz);
        const x = p.x + (dx / dl) * 1.6, z = p.z + (dz / dl) * 1.6;
        A.place(x, z, Math.atan2(p.x - x, p.z - z));
        await M.secs(1);
        watch();
        g.director.talkTo('elder');
        await M.secs(2.5);
        window.__lensNote = { elder: [p.x, p.z], yurt: [y.x, y.z, y.r], rider: [x, z], talk: !!g.director.dialogue };
        A.quiet();
      },
    },
    {
      id: 'lens/photo-gallop', name: 'photo mode opened at a gallop (order 4.7b)', expect: 'clean', hour: 10.5,
      // the Wolf Road at a gallop; photo mode from the pause screen, the lens swept round him and his horse, low and
      // high, near and far, and the point walked off the road and back
      async setup(M, A) {
        const g = A.g;
        A.progress('mq_stones');
        A.clear();
        A.ride(-30, -2, -Math.PI / 2);
        await M.secs(1);
        A.stick({ moveY: 1, hold: ['sprint'] });
        await M.secs(4);
        watch();
        g.menus.show('pause');
        g.menus.show('photo');
        await photoSweep(g, M);
        g.menus.close();
        A.stick(null);
        await M.secs(1);
      },
    },
    {
      id: 'lens/photo-fight', name: 'photo mode opened in a fight (order 4.7b)', expect: 'clean', hour: 10.5,
      // on foot on the Wolf Meadows with three wolves on him; photo mode, the same sweep among them
      async setup(M, A) {
        const g = A.g;
        A.progress('mq_stones');
        A.clear();
        A.place(-120, 70, 0);
        await M.secs(1);
        for (const [dx, dz] of [[4, 3], [-3, 4], [1, -4]]) A.spawn('wolf', -120 + dx, 70 + dz);
        await M.secs(2.5);
        watch();
        g.menus.show('pause');
        g.menus.show('photo');
        await photoSweep(g, M);
        window.__lensNote = { foes: g.combat.enc.actors.filter((a) => a.alive).length, photo: g.photo.active };
        g.menus.close();
        await M.secs(1);
      },
    },
  ];
})();
