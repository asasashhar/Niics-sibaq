import serverEntry from '../apps/niics-victory-showcase/dist/server/server.js';

export default {
  async fetch(request) {
    return serverEntry.fetch(request);
  },
};
