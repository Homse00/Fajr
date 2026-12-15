/**
 * Appens klocka. All kod som behöver "nu" går via den här, så att testerna kan
 * styra tiden exakt utan att påverka React eller timers.
 */
export const clock = {
  now(): Date {
    return new Date();
  },
};

export const nowMs = () => clock.now().getTime();
