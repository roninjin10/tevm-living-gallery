// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

/// Local experiment. The four toy addresses are impersonated inside Tevm.
contract Gallery {
    struct Work {
        uint32 seed;
        uint8 series;
        uint8 owner;
        uint8 venue;
        uint16 age;
        uint16 light;
        uint16 drift;
        uint8 loans;
        uint8 transfers;
        uint8 steps;
    }

    mapping(uint32 => Work) public works;
    mapping(uint32 => mapping(uint8 => Work)) public history;
    event Recorded(uint32 indexed id, uint8 step, uint8 action, uint32 value);

    function act(uint32 id, uint8 action, uint32 value, uint8 series) external {
        require(id != 0 && uint160(msg.sender) >= 0x1100 && uint160(msg.sender) < 0x1104, "Unknown account or work");
        uint8 actor = uint8(uint160(msg.sender) - 0x1100);
        Work storage w = works[id];
        if (action == 0) {
            require(w.steps == 0 && series < 3 && value > 0 && value <= 999999, "Invalid planting");
            w.seed = value;
            w.series = series;
            w.owner = actor;
            w.drift = uint16(value % 997);
        } else {
            require(w.steps > 0 && w.owner == actor, "Only the current owner can edit");
            require(series == 0, "Unexpected series");
            if (action == 1) {
                require(value < 4 && value != w.venue, "Choose another gallery");
                w.venue = uint8(value);
                if (value != 0) w.loans++;
            } else if (action == 2) {
                require(value > 0 && value <= 25 && w.age + value <= 200, "Invalid duration");
                w.age += uint16(value);
                w.light += uint16(value) * (1 + 2 * w.venue);
            } else {
                require(action == 3 && value < 4 && value != w.owner, "Choose another owner");
                w.owner = uint8(value);
                w.transfers++;
            }
            w.drift = uint16((uint32(w.drift)*31 + action*11 + value*17 + w.venue*23 + w.owner*13) % 997);
        }
        require(w.steps < 32, "Archive full");
        history[id][++w.steps] = w;
        emit Recorded(id, w.steps, action, value);
    }
}
