import infinityOneDevice from "@/assets/infinity-1-device.jpg";

/**
 * What renders before the 3D chunk arrives — and instead of it, on a device
 * with no WebGL. The product render still shows the device, so nobody lands on
 * an empty frame.
 */
export function StageFallback({ unsupported = false }: { unsupported?: boolean }) {
  return (
    <div className="flex h-full w-full items-center justify-center p-6">
      <figure className="flex max-w-xs flex-col items-center">
        <img
          src={infinityOneDevice}
          alt="The HoloDock handheld unit stood upright against black, projecting a teal beam from the lens ring at its top"
          width={1024}
          height={1280}
          className="hairline h-auto w-full max-w-[15rem] opacity-70"
        />
        <figcaption className="label-mono mt-4 text-center text-steel">
          {unsupported
            ? "3D view needs WebGL — showing the product render instead"
            : "Loading the interactive device…"}
        </figcaption>
      </figure>
    </div>
  );
}
