"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useUser } from "../context/UserContext";

type CartItem = {
  id: string;
  nombre: string;
  precio?: number | string;
  descuento?: number | string;
  cantidad?: number;
  stock?: number;
  imagenes?: string[];
};

type MiniCartDrawerProps = {
  isOpen: boolean;
  onClose: () => void;
  addedProduct?: Partial<CartItem> | null;
};

const AUTO_CLOSE_MS = 6000;
const ANIM_MS = 300;
const SWIPE_CLOSE_PX = 90;

const CSS = `
.mc-panel{position:absolute;left:0;right:0;bottom:0;display:flex;flex-direction:column;max-height:85vh;max-height:85dvh;border-radius:24px 24px 0 0;outline:none;transform:translateY(100%);transition:transform ${ANIM_MS}ms ease-out}
.mc-panel.mc-open{transform:none}
@media (min-width:768px){.mc-panel{top:4rem;left:auto;width:320px;max-height:none;border-radius:0;transform:translateX(100%)}}
@media (prefers-reduced-motion:reduce){.mc-panel{transition:none}}
.mc-head{display:flex;align-items:center;justify-content:space-between;padding:10px 12px 10px 20px}
.mc-foot{flex-shrink:0;padding:16px 20px calc(12px + env(safe-area-inset-bottom,0px))}
.mc-cta{width:100%;height:56px;border:0;border-radius:16px;background:#6a55e0;color:#fff;font-size:16px;font-weight:700;cursor:pointer}
.mc-cta:hover{background:#5843cc}
`;

const money = (n: number) => `$${n.toFixed(2)}`;

const precios = (item: CartItem) => {
  const precioFinal = Number(item.precio || 0);
  const porcentajeDescuento = Number(item.descuento || 0);

  // El precio guardado es el precio FINAL con descuento
  // El precio tachado es el precio original antes del descuento
  const precioTachado = porcentajeDescuento > 0 && porcentajeDescuento < 100
    ? Math.round(precioFinal / (1 - porcentajeDescuento / 100))
    : precioFinal;

  const ahorro = precioTachado - precioFinal;

  return {
    precioConDescuento: precioFinal,
    precioTachado,
    ahorro,
    descuentoPorcentaje: porcentajeDescuento > 0 ? porcentajeDescuento : 0
  };
};

export default function MiniCartDrawer({ isOpen, onClose, addedProduct }: MiniCartDrawerProps) {
  const { carrito, isCliente, isAdmin, updateCartQuantity, removeCarrito } = useUser();
  const router = useRouter();

  const [montado, setMontado] = useState(false);
  const [visible, setVisible] = useState(false);
  const [autoCierre, setAutoCierre] = useState(false);
  const [porEliminar, setPorEliminar] = useState<string | null>(null);
  const [dragY, setDragY] = useState(0);

  const panelRef = useRef<HTMLDivElement>(null);
  const touchStart = useRef<number | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const items = carrito as CartItem[];
  // El producto recién añadido va primero
  const ordenados = addedProduct?.id
    ? [...items].sort((a, b) => Number(b.id === addedProduct.id) - Number(a.id === addedProduct.id))
    : items;

  const unidades = items.reduce((s, i) => s + (i.cantidad || 1), 0);
  const subtotal = items.reduce((s, i) => s + precios(i).precioConDescuento * (i.cantidad || 1), 0);
  const ahorro = items.reduce((s, i) => {
    const p = precios(i);
    return s + p.ahorro * (i.cantidad || 1);
  }, 0);

  // Entrada y salida animadas
  useEffect(() => {
    if (isOpen) {
      setMontado(true);
      setPorEliminar(null);
      setDragY(0);
      return;
    }
    setVisible(false);
    const t = setTimeout(() => setMontado(false), ANIM_MS);
    return () => clearTimeout(t);
  }, [isOpen]);

  useEffect(() => {
    if (!montado || !isOpen) return;
    const raf = requestAnimationFrame(() => requestAnimationFrame(() => setVisible(true)));
    return () => cancelAnimationFrame(raf);
  }, [montado, isOpen]);

  // Solo se cierra solo si apareció al añadir un producto y nadie lo toca
  useEffect(() => {
    setAutoCierre(isOpen && !!addedProduct);
  }, [isOpen, addedProduct?.id]);

  useEffect(() => {
    if (!autoCierre) return;
    const t = setTimeout(() => onCloseRef.current(), AUTO_CLOSE_MS);
    return () => clearTimeout(t);
  }, [autoCierre, addedProduct?.id]);

  // Bloqueo de scroll, foco y teclado
  useEffect(() => {
    if (!montado) return;
    const previo = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return onCloseRef.current();
      if (e.key !== "Tab" || !panelRef.current) return;
      setAutoCierre(false);
      const focusables = panelRef.current.querySelectorAll<HTMLElement>("button:not(:disabled), a[href]");
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const activo = document.activeElement;
      if (e.shiftKey && (activo === first || activo === panelRef.current)) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && activo === last) {
        e.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener("keydown", onKey);

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previo?.focus();
    };
  }, [montado]);

  const irAlCarrito = () => {
    onClose();
    router.push(isAdmin ? "/admin/cart" : isCliente ? "/home/cart" : "/cart");
  };

  // Deslizar hacia abajo para cerrar (móvil)
  const onTouchStart = (e: React.TouchEvent) => {
    if (window.innerWidth < 768) touchStart.current = e.touches[0].clientY;
  };
  const onTouchMove = (e: React.TouchEvent) => {
    if (touchStart.current !== null) setDragY(Math.max(0, e.touches[0].clientY - touchStart.current));
  };
  const onTouchEnd = () => {
    if (dragY > SWIPE_CLOSE_PX) onClose();
    touchStart.current = null;
    setDragY(0);
  };

  if (!montado) return null;

  const interactuar = () => setAutoCierre(false);

  return createPortal(
    <div className="fixed inset-0" style={{ zIndex: 100000 }}>
      <div
        className={`absolute inset-0 bg-slate-950/50 transition-opacity duration-300 ${visible ? "opacity-100" : "opacity-0"}`}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Un solo panel: hoja inferior en móvil, lateral derecho en escritorio */}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="minicart-titulo"
        tabIndex={-1}
        onPointerDown={interactuar}
        onPointerMove={interactuar}
        onWheel={interactuar}
        style={dragY ? { transform: `translateY(${dragY}px)`, transition: "none" } : undefined}
        className={`mc-panel bg-white shadow-2xl dark:bg-slate-900 ${visible ? "mc-open" : ""}`}
      >
        <style>{CSS}</style>
        {/* Encabezado */}
        <div
          onTouchStart={onTouchStart}
          onTouchMove={onTouchMove}
          onTouchEnd={onTouchEnd}
          onTouchCancel={onTouchEnd}
          className="touch-none border-b border-slate-200 dark:border-white/10"
        >
          <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-slate-300 dark:bg-white/20 md:hidden" />
          <div className="mc-head">
            <div aria-live="polite">
              <h2 id="minicart-titulo" className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
                {addedProduct && (
                  <span aria-hidden="true" className="material-icons-round text-[22px] text-emerald-600 dark:text-emerald-400">
                    check_circle
                  </span>
                )}
                {addedProduct ? "Añadido a tu carrito" : "Tu carrito"}
              </h2>
              <p className="text-sm text-slate-500 dark:text-white/60">
                {unidades} {unidades === 1 ? "artículo" : "artículos"}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar carrito"
              className="flex h-11 w-11 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-[#7b68ee] dark:text-white/70 dark:hover:bg-white/10"
            >
              <span aria-hidden="true" className="material-icons-round">close</span>
            </button>
          </div>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-14 text-center">
            <span aria-hidden="true" className="material-icons-round text-5xl text-slate-300 dark:text-white/20">
              shopping_bag
            </span>
            <p className="text-slate-600 dark:text-white/70">Aún no has añadido productos.</p>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-[#6a55e0] px-6 py-3 font-semibold text-white hover:bg-[#5843cc]"
            >
              Ver productos
            </button>
          </div>
        ) : (
          <>
            <ul className="min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto overscroll-contain dark:divide-white/5">
              {ordenados.map((item) => {
                const { precioConDescuento, precioTachado, descuentoPorcentaje } = precios(item);
                const cantidad = item.cantidad || 1;
                const nuevo = item.id === addedProduct?.id;
                const sinMas = item.stock !== undefined && cantidad >= item.stock;

                return (
                  <li
                    key={item.id}
                    className={`flex gap-4 px-5 py-4 md:gap-3 md:px-4 ${nuevo ? "bg-[#7b68ee]/10" : ""}`}
                  >
                    <div className="relative h-20 w-20 flex-shrink-0 overflow-hidden rounded-xl bg-slate-100 dark:bg-white/5">
                      <Image
                        src={item.imagenes?.[0] || "/logo_tecno.png"}
                        alt={item.nombre}
                        fill
                        sizes="80px"
                        className="object-contain p-1.5"
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3 md:flex-col md:gap-1">
                        <p className="line-clamp-2 text-sm font-medium text-slate-900 dark:text-white">{item.nombre}</p>
                        <div className="text-right tabular-nums md:flex md:items-baseline md:gap-2 md:text-left">
                          <p className="text-sm font-bold text-slate-900 dark:text-white">{money(precioConDescuento * cantidad)}</p>
                          {descuentoPorcentaje > 0 && (
                            <p className="text-xs text-slate-400 line-through">{money(precioTachado * cantidad)}</p>
                          )}
                        </div>
                      </div>

                      {descuentoPorcentaje > 0 && (
                        <p className="mt-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">-{descuentoPorcentaje}% de descuento</p>
                      )}

                      {porEliminar === item.id ? (
                        <div className="mt-2 flex items-center gap-2 text-sm">
                          <span className="text-slate-600 dark:text-white/70">¿Quitar?</span>
                          <button
                            type="button"
                            onClick={() => {
                              removeCarrito(item.id);
                              setPorEliminar(null);
                              panelRef.current?.focus();
                            }}
                            className="h-9 rounded-lg bg-red-600 px-3 font-semibold text-white hover:bg-red-700"
                          >
                            Sí, quitar
                          </button>
                          <button
                            type="button"
                            onClick={() => setPorEliminar(null)}
                            className="h-9 rounded-lg px-3 font-semibold text-slate-700 hover:bg-slate-100 dark:text-white dark:hover:bg-white/10"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <div className="mt-2 flex items-center justify-between">
                          <div className="flex items-center rounded-full border border-slate-200 dark:border-white/15">
                            <button
                              type="button"
                              onClick={() =>
                                cantidad === 1 ? setPorEliminar(item.id) : updateCartQuantity(item.id, cantidad - 1)
                              }
                              aria-label={cantidad === 1 ? `Quitar ${item.nombre}` : `Reducir cantidad de ${item.nombre}`}
                              className="flex h-9 w-9 items-center justify-center rounded-full text-slate-700 hover:bg-slate-100 dark:text-white/80 dark:hover:bg-white/10"
                            >
                              <span aria-hidden="true" className="material-icons-round text-[18px]">
                                {cantidad === 1 ? "delete_outline" : "remove"}
                              </span>
                            </button>
                            <span className="w-8 text-center text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
                              {cantidad}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateCartQuantity(item.id, cantidad + 1)}
                              disabled={sinMas}
                              aria-label={`Aumentar cantidad de ${item.nombre}`}
                              className="flex h-9 w-9 items-center justify-center rounded-full text-slate-700 hover:bg-slate-100 disabled:opacity-30 dark:text-white/80 dark:hover:bg-white/10"
                            >
                              <span aria-hidden="true" className="material-icons-round text-[18px]">add</span>
                            </button>
                          </div>

                          {cantidad > 1 && (
                            <button
                              type="button"
                              onClick={() => setPorEliminar(item.id)}
                              className="h-9 px-2 text-xs text-slate-500 underline underline-offset-2 hover:text-red-600 dark:text-white/50"
                            >
                              Quitar
                            </button>
                          )}
                        </div>
                      )}

                      {sinMas && <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">No hay más unidades disponibles</p>}
                    </div>
                  </li>
                );
              })}
            </ul>

            {/* Pie fijo: total y acción principal siempre visibles */}
            <div className="mc-foot border-t border-slate-200 dark:border-white/10">
              {ahorro > 0 && (
                <div className="mb-1 flex justify-between text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                  <span>Estás ahorrando</span>
                  <span className="tabular-nums">{money(ahorro)}</span>
                </div>
              )}
              <div className="mb-3 flex items-baseline justify-between text-slate-900 dark:text-white">
                <span className="font-semibold">Subtotal</span>
                <span className="text-2xl font-black tabular-nums">{money(subtotal)}</span>
              </div>
              <button
                type="button"
                onClick={irAlCarrito}
                className="mc-cta"
              >
                Ir a pagar
              </button>
              <button
                type="button"
                onClick={onClose}
                className="mt-1 h-11 w-full text-sm font-semibold text-slate-600 hover:text-slate-900 dark:text-white/70 dark:hover:text-white"
              >
                Seguir comprando
              </button>
            </div>
          </>
        )}

        {/* Tiempo restante antes del cierre automático */}
        {autoCierre && (
          <div aria-hidden="true" className="absolute inset-x-6 top-0 h-0.5 overflow-hidden motion-reduce:hidden md:inset-x-0">
            <div
              key={addedProduct?.id}
              className="h-full origin-left bg-[#7b68ee]"
              style={{ animation: `minicart-tiempo ${AUTO_CLOSE_MS}ms linear forwards` }}
            />
            <style>{`@keyframes minicart-tiempo { to { transform: scaleX(0); } }`}</style>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}