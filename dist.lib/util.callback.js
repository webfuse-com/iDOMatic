function configurable(create) {
  return Object.assign(create({}), {
    withSettings: (settings = {}) => create(settings)
  });
}
export {
  configurable
};
