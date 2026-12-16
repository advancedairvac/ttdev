import { PageLoadingDiamond } from "@/components/ui/diamond-progress";

const placeholder = "rounded-sm bg-neutral-200";
const initialGroups = [{ id: "loading", users: [{ id: 1 }, { id: 2 }, { id: 3 }] }];

export default function DashboardHoursSkeleton({ groups = initialGroups }) {
  return (
    <div>
      <PageLoadingDiamond label="Loading dashboard hours" />
      <div aria-hidden="true" className="motion-safe:animate-pulse">
        <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-y-4 border border-neutral-300 bg-white px-4 py-3 text-neutral-950">
          <div className="flex flex-col gap-0.5">
            <span className="text-base font-bold uppercase">Totals</span>
            <span className="text-[11px] font-medium uppercase text-neutral-600">All techs</span>
          </div>
          <div className="size-10 rounded-full border-[3px] border-neutral-200 sm:size-11 lg:size-14" />
          <span className="relative size-5 justify-self-end text-neutral-600">
            <span className="absolute inset-x-0 top-1/2 h-px bg-current" />
            <span className="absolute inset-y-0 left-1/2 w-px bg-current" />
          </span>
          <div className="col-span-3 grid grid-cols-[1fr_auto_1fr] items-center gap-2 py-0.5">
            <div className={`${placeholder} h-3 w-full max-w-28`} />
            <div className="size-0.5 rounded-full bg-neutral-300 lg:size-1.5" />
            <div className={`${placeholder} h-3 w-full max-w-24 justify-self-end`} />
          </div>
        </div>
        {groups.map(({ id, users }, index) => (
          <div key={id} className={index === 0 ? "mt-7" : "mt-12 md:mt-16"}>
            <div className="mb-4 flex h-7 items-center px-4">
              <div className={`${placeholder} h-4 w-36`} />
            </div>
            <div className="grid gap-2">
              {users.map(({ id: technicianId }) => (
                <div key={technicianId} className="grid min-h-[7.5rem] grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 border border-neutral-300 bg-white px-4 py-3">
                  <div className="flex flex-col gap-2 self-start">
                    <div className={`${placeholder} h-4 w-full max-w-44`} />
                    <div className={`${placeholder} h-2.5 w-full max-w-20`} />
                  </div>
                  <div className={`${placeholder} size-4 self-start justify-self-end`} />
                  <div className={`${placeholder} h-3 w-full max-w-60`} />
                  <div className="size-10 rounded-full border-[3px] border-neutral-200 sm:size-11" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
