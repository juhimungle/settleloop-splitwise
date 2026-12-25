"use client";

import React, { useEffect, useRef, useState } from "react";
import CartoonFriendsIllustration from "./CartoonHero2D";

export default function CartoonHero3D() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [osReducedMotion, setOsReducedMotion] = useState(false);
  const [overrideMotion, setOverrideMotion] = useState(false);
  const overrideRef = useRef(false);

  useEffect(() => {
    overrideRef.current = overrideMotion;
  }, [overrideMotion]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    let disposed = false;
    let observer: ResizeObserver | null = null;
    let cleanupRenderer: (() => void) | null = null;

    async function init() {
      if (!stage) return;
      try {
        const THREE = await import("three");
        if (disposed) return;

        const renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: true,
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.shadowMap.enabled = true;

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
        scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8fd0, 2.2));
        const sun = new THREE.DirectionalLight(0xffffff, 1.6);
        sun.position.set(3, 6, 5);
        sun.castShadow = true;
        scene.add(sun);

        const mat = (c: number) =>
          new THREE.MeshStandardMaterial({ color: c, roughness: 0.65 });

        function add(
          parent: InstanceType<typeof THREE.Object3D>,
          geo: ConstructorParameters<typeof THREE.Mesh>[0],
          color: number,
          x = 0,
          y = 0,
          z = 0
        ) {
          const m = new THREE.Mesh(geo, mat(color));
          m.position.set(x, y, z);
          m.castShadow = true;
          parent.add(m);
          return m;
        }

        function friend(x: number, shirt: number, skin: number, hair: number) {
          const g = new THREE.Group();
          g.position.x = x;
          add(
            g,
            new THREE.CapsuleGeometry(0.48, 0.65, 8, 24),
            shirt,
            0,
            0.8
          );
          const head = new THREE.Group();
          head.position.y = 2.05;
          g.add(head);
          add(head, new THREE.SphereGeometry(0.52, 32, 32), skin);
          add(
            head,
            new THREE.SphereGeometry(
              0.55,
              32,
              16,
              0,
              Math.PI * 2,
              0,
              Math.PI * 0.42
            ),
            hair
          ).rotation.x = -0.35;

          const eyes = [-0.18, 0.18].map((ex) =>
            add(
              head,
              new THREE.SphereGeometry(0.065, 16, 16),
              0x161a3a,
              ex,
              0.02,
              0.49
            )
          );
          add(
            head,
            new THREE.TorusGeometry(0.17, 0.03, 8, 24, Math.PI),
            0x161a3a,
            0,
            -0.16,
            0.48
          ).rotation.z = Math.PI;

          const arms = [-1, 1].map((side) => {
            const pivot = new THREE.Group();
            pivot.position.set(side * 0.48, 1.25, 0);
            g.add(pivot);
            add(
              pivot,
              new THREE.CapsuleGeometry(0.12, 0.45, 6, 12),
              shirt,
              0,
              -0.3
            );
            add(
              pivot,
              new THREE.SphereGeometry(0.14, 16, 16),
              skin,
              0,
              -0.66
            );
            pivot.rotation.z = side * 0.35;
            return pivot;
          });

          [-0.22, 0.22].forEach((lx) =>
            add(
              g,
              new THREE.CapsuleGeometry(0.14, 0.2, 6, 12),
              0x161a3a,
              lx,
              -0.05
            )
          );
          scene.add(g);
          return { g, head, eyes, arms };
        }

        const friends = [
          friend(-1.5, 0x3438b8, 0xf2c29b, 0x2b1b17),
          friend(0, 0xf08a3c, 0xc98b64, 0x161a3a),
          friend(1.5, 0x138a7e, 0xe0a87e, 0x5b3320),
        ];

        const floor = new THREE.Mesh(
          new THREE.CircleGeometry(3, 64),
          mat(0xc3c7f4)
        );
        floor.rotation.x = -Math.PI / 2;
        floor.position.y = -0.3;
        floor.receiveShadow = true;
        scene.add(floor);

        const bills = (
          [
            [-2, 3.2, 0x3438b8],
            [0.1, 3.55, 0xf08a3c],
            [2, 3.1, 0x138a7e],
          ] as Array<[number, number, number]>
        ).map(([x, y, c]) => {
          const g = new THREE.Group();
          g.position.set(x, y, -0.2);
          add(g, new THREE.BoxGeometry(0.62, 0.8, 0.05), 0xffffff);
          [0.18, 0, -0.18].forEach((ly) =>
            add(g, new THREE.BoxGeometry(0.4, 0.07, 0.02), c, 0, ly, 0.04)
          );
          g.userData.y = y;
          scene.add(g);
          return g;
        });

        stage.innerHTML = "";
        renderer.domElement.style.display = "block";
        renderer.domElement.style.width = "100%";
        renderer.domElement.style.height = "100%";
        renderer.domElement.style.maxWidth = "100%";
        stage.appendChild(renderer.domElement);

        let pointer = 0;
        const onPointerMove = (e: PointerEvent) => {
          const r = stage.getBoundingClientRect();
          pointer = (e.clientX - r.left) / r.width - 0.5;
        };
        const onPointerLeave = () => {
          pointer = 0;
        };
        stage.addEventListener("pointermove", onPointerMove);
        stage.addEventListener("pointerleave", onPointerLeave);

        const still = window.matchMedia("(prefers-reduced-motion: reduce)");
        setOsReducedMotion(still.matches);

        function draw(ms: number) {
          const paused = still.matches && !overrideRef.current;
          const t = paused ? 0 : ms / 1000;
          friends.forEach((f, i) => {
            f.g.position.y = paused
              ? 0
              : Math.abs(Math.sin(t * 2 + i)) * 0.18;
            f.head.rotation.z = paused
              ? 0
              : Math.sin(t * 1.4 + i * 2) * 0.1;
            f.head.rotation.y = paused ? 0 : pointer * 0.8;
            const blink = !paused && (t + i * 1.3) % 3.5 < 0.12;
            f.eyes.forEach((e) => {
              e.scale.y = blink ? 0.15 : 1;
            });
            f.arms[1].rotation.z =
              i === 2 && !paused ? 2.4 + Math.sin(t * 6) * 0.3 : 0.35;
          });
          bills.forEach((b, i) => {
            b.position.y =
              (b.userData.y as number) +
              (paused ? 0 : Math.sin(t * 1.5 + i * 2) * 0.15);
            b.rotation.y = paused ? 0 : Math.sin(t + i) * 0.6;
          });
          camera.position.x = paused ? 0 : pointer * 1.6;
          camera.lookAt(0, 1.6, 0);
          renderer.render(scene, camera);
        }

        function resize() {
          if (!stage) return;
          const w = stage.clientWidth || 320;
          const h = stage.clientHeight || 360;
          renderer.setSize(w, h);
          camera.aspect = w / h;
          camera.position.set(0, 2.4, Math.max(8, 8.2 / camera.aspect));
          camera.updateProjectionMatrix();
        }

        observer = new ResizeObserver(() => {
          resize();
          draw(performance.now());
        });
        observer.observe(stage);
        resize();
        renderer.setAnimationLoop(draw);

        cleanupRenderer = () => {
          stage.removeEventListener("pointermove", onPointerMove);
          stage.removeEventListener("pointerleave", onPointerLeave);
          renderer.setAnimationLoop(null);
          renderer.dispose();
        };
      } catch {
        if (!disposed) setWebglFailed(true);
      }
    }

    void init();

    return () => {
      disposed = true;
      observer?.disconnect();
      cleanupRenderer?.();
    };
  }, []);

  if (webglFailed) {
    return <CartoonFriendsIllustration />;
  }

  return (
    <div className="space-y-1.5">
      <div
        ref={stageRef}
        role="img"
        aria-label="Three cartoon friends with floating trip bills"
        className="h-[360px] sm:h-[420px] w-full rounded-[32px] bg-[#DFE1FB] overflow-hidden grid place-items-center text-sm font-medium text-[#464B6B]"
      >
        Loading the friends…
      </div>
      {osReducedMotion && (
        <div className="flex items-center justify-between px-2 text-xs text-[#464B6B]">
          <span>Animation paused (Windows reduced-motion is on)</span>
          <button
            type="button"
            onClick={() => setOverrideMotion((v) => !v)}
            className="font-semibold text-[#3438B8] underline cursor-pointer"
          >
            {overrideMotion ? "Pause animation" : "Play animation"}
          </button>
        </div>
      )}
    </div>
  );
}
