type CategoryComponentType = {
  name: string;
  item: string[];
};

export function CategoryGroup({ name, item }: CategoryComponentType) {
  return (
    <fieldset style={{ border: "0px" }}>
      {item.map((item1, index) => (
        <div key={index}>
          <input
            type="radio"
            name={name}
            value={item1}
            id={`${name}-${index}`}
            required
          />
          <label htmlFor={`${name}-${index}`}>{item1}</label>
        </div>
      ))}
    </fieldset>
  );
}
