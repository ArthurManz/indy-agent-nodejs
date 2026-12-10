'use strict';
// Use a dedicated store file for tests so they never touch a real
// agent's ~/.indy_client/agent_store.json.
process.env.INDY_AGENT_USERNAME = 'test-agent';

const fs = require('fs');
const path = require('path');
const homedir = require('os').homedir();
const store = require('../store');
const StoreModule = store.StoreModule;
const storeFileName = (process.env.INDY_AGENT_USERNAME || 'agent') + '_store.json';
const storePath = path.join(homedir, '/.indy_client/', storeFileName);

describe('store', function() {
    describe('messages', () => {
        beforeAll(() => {
            store.setUp();
        });
        beforeEach(function() {
            store.messages.clear();
        });

        afterEach(function() {
            store.messages.clear();
        });

        it('messages.getAll() should create file and return empty array, be persistent', function() {
            expect(store.messages.getAll()).toEqual([]);
            expect(fs.existsSync(storePath)).toBe(true);
            store.messages.write(10, { some: 'message' });
            store.messages.write(20, { another: 'message' });
            const all = store.messages.getAll();
            expect(all.length).toBe(2);
            expect(all[0].did).toBe(10);
            expect(all[0].message).toEqual({ some: 'message' });
            expect(all[1].did).toBe(20);
            const persisted = JSON.parse(fs.readFileSync(storePath));
            expect(persisted.pendingMessages.length).toBe(2);
            expect(persisted.pendingMessages[0].did).toBe(10);
            store.messages.clear();
            expect(store.messages.getAll()).toEqual([]);
            expect(JSON.parse(fs.readFileSync(storePath)).pendingMessages).toEqual([]);
        });

        it('messages.get(id) should get the right message', function() {
            const id = store.messages.write(10, 'Hello');
            store.messages.write(20, 'Hello');
            const record = store.messages.get(id);
            expect(record).not.toBeNull();
            expect(record.id).toBe(id);
            expect(record.did).toBe(10);
            expect(record.message).toBe('Hello');
        });

        it('message.delete(id) should delete the right message', function() {
            const firstId = store.messages.write(20, 'Hello');
            const secondId = store.messages.write(10, 'Hello');
            store.messages.delete(firstId);
            const all = store.messages.getAll();
            expect(all.length).toBe(1);
            expect(all[0].id).toBe(secondId);
            expect(all[0].did).toBe(10);
        });
    });

    describe('external-store', function() {
        it('Given a valid external store isValidExternalStore method should return true', function() {
            expect(store.setUp(validStore)).toBe(validStore);
        });

        it('Given a invalid external store, missing one module, isValidExternalStore method should return false', function() {
            expect(store.setUp(inValidStoreMissingModule)).not.toBe(validStore);
        });

        it('Given a invalid external store, with one invalid module, isValidExternalStore method should return false', function() {
            expect(store.setUp(inValidStoreInvalidModule)).not.toBe(validStore);
        });
    });
});

class ValidModule extends StoreModule {
    constructor() {
        super();
        this.getAll = getAll;
        this.clear = clear;
        this.write = write;
        this.get = get;
        this.delete = deleteItem;

        function getAll() {}
        function clear() {}
        function write() {}
        function get() {}
        function deleteItem() {}
    }
}

class InvalidValidModule extends StoreModule {
    constructor() {
        super();
        this.getAll = getAll;
        this.write = write;
        this.delete = deleteItem;

        function getAll() {}
        function write() {}
        function deleteItem() {}
    }
}

const validStore = {
    messages: new ValidModule(),
    pendingRelationships: new ValidModule(),
    pendingCredentialOffers: new ValidModule(),
    pendingCredentialRequests: new ValidModule(),
    pendingProofRequests: new ValidModule()
};

const inValidStoreMissingModule = {
    pendingRelationships: new ValidModule(),
    pendingCredentialOffers: new ValidModule(),
    pendingCredentialRequests: new ValidModule(),
    pendingProofRequests: new ValidModule()
};

const inValidStoreInvalidModule = {
    messages: new InvalidValidModule(),
    pendingRelationships: new ValidModule(),
    pendingCredentialOffers: new ValidModule(),
    pendingCredentialRequests: new ValidModule(),
    pendingProofRequests: new ValidModule()
};
