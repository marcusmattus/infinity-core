import { PodImg } from "@/components/pod/PodImg";

/**
 * What renders before the 3D chunk arrives — and instead of it, on a device
 * with no WebGL. The product render still shows the device, so nobody lands on
 * an empty frame.
 */
export function StageFallback({ unsupported = false }: { unsupported?: boolean }) {
  return (
    <div className="flex h-full w-full items-center justify-center p-6">
      <figure className="flex max-w-xs flex-col items-center">
        <PodImg
          shot="pod-product-void"
          alt="The HoloDock in the void finish, lit against black. Render."
          ratio={1}
          sizes="16rem"
          className="hairline w-full max-w-[16rem] opacity-70"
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
