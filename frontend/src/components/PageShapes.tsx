/**
 * Animated background shapes — mirrors the landing page hero.
 * Place inside a `relative overflow-hidden` container.
 * Add `relative z-10` to sibling content so it sits above the shapes.
 */
export default function PageShapes() {
  return (
    <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
      <div className="shape shape-1" />
      <div className="shape shape-2" />
      <div className="shape shape-3" />
      <div className="glass-orb orb-1" />
      <div className="glass-orb orb-2" />
      <div className="motion-trail" />
    </div>
  );
}
