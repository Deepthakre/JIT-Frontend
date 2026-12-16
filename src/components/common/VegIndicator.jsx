export default function VegIndicator({ isVeg = true, showLabel = false }) {
  return (
    <span
      className="inline-flex items-center gap-1.5"
      title={isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
    >
      <span
        className={`flex h-4 w-4 items-center justify-center rounded-[3px] border-2 ${
          isVeg ? 'border-emerald-600' : 'border-red-600'
        }`}
      >
        <span
          className={`h-2 w-2 rounded-full ${
            isVeg ? 'bg-emerald-600' : 'bg-red-600'
          }`}
        />
      </span>
      {showLabel && (
        <span className="text-xs font-medium text-slate-600">
          {isVeg ? 'Veg' : 'Non-Veg'}
        </span>
      )}
    </span>
  );
}
